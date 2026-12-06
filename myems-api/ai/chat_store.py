"""User-scoped AI chat history storage backed by JSON files.

Each user owns a single file holding up to MAX_SESSIONS recent sessions. A write
drops the oldest session once the limit is reached, so a file stays bounded and
no TTL/cleanup job is required.

The API runs under gunicorn with several worker processes, therefore read-modify-
write cycles are serialized with an OS file lock and file contents are replaced
atomically (write to a temp file, then os.replace).
"""
import logging
import os
import re
import threading
from datetime import datetime, timezone

import simplejson as json

import config

logger = logging.getLogger(__name__)

MAX_SESSIONS = 5
MAX_SESSION_ID_CHARS = 128

_ALLOWED_FIELDS = ('messages', 'apiMessages', 'pagePath', 'pageTitle', 'reportContext', 'reportLabel')

_UUID_RE = re.compile(r'^[0-9a-fA-F-]{8,64}$')

# Guards readers/writers within a single process; the file lock covers the rest.
_thread_lock = threading.Lock()

try:
    import fcntl
except ImportError:  # pragma: no cover - non-POSIX fallback
    fcntl = None


def _now_iso():
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _store_dir():
    path = str(getattr(config, 'ai_chat_store_dir', '') or '').strip()
    return path or '/myems-api/ai/chat'


def _user_file(user_uuid):
    if not isinstance(user_uuid, str):
        return None
    key = user_uuid.strip()
    if not key or not _UUID_RE.match(key):
        return None
    return os.path.join(_store_dir(), 'ai_chat_' + key + '.json')


def _ensure_dir(path):
    try:
        os.makedirs(os.path.dirname(path), exist_ok=True)
    except OSError:
        logger.exception('Failed to create AI chat store directory for %s', path)


class _FileLock:
    """Exclusive lock on a dedicated .lock file (works across processes).

    The parent directory is created when the lock is entered.
    """

    def __init__(self, path):
        self._path = path
        self._fd = None

    def __enter__(self):
        _ensure_dir(self._path)
        self._fd = open(self._path, 'a+')
        if fcntl is not None:
            fcntl.flock(self._fd.fileno(), fcntl.LOCK_EX)
        return self

    def __exit__(self, exc_type, exc, tb):
        if self._fd is not None:
            if fcntl is not None:
                try:
                    fcntl.flock(self._fd.fileno(), fcntl.LOCK_UN)
                except OSError:
                    pass
            self._fd.close()
            self._fd = None
        return False


def _read_sessions(path):
    try:
        with open(path, 'r', encoding='utf-8') as file:
            data = json.load(file)
    except (OSError, ValueError):
        return []
    sessions = data.get('sessions') if isinstance(data, dict) else None
    return sessions if isinstance(sessions, list) else []


def _write_sessions(path, sessions):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as file:
        json.dump({'version': 1, 'sessions': sessions}, file, ensure_ascii=False)
        file.flush()
        os.fsync(file.fileno())
    os.replace(tmp, path)


def _find(sessions, session_id):
    for session in sessions:
        if isinstance(session, dict) and session.get('sessionId') == session_id:
            return session
    return None


def _trim(sessions):
    valid = [s for s in sessions if isinstance(s, dict) and s.get('sessionId')]
    valid.sort(key=lambda s: s.get('updatedAt') or '', reverse=True)
    del valid[MAX_SESSIONS:]
    sessions[:] = valid


def _session_messages(session):
    messages = session.get('messages') if isinstance(session, dict) else None
    return messages if isinstance(messages, list) else []


def get_session(user_uuid, session_id):
    path = _user_file(user_uuid)
    if not path or not session_id:
        return None
    with _thread_lock:
        with _FileLock(path + '.lock'):
            session = _find(_read_sessions(path), session_id)
            return dict(session) if session else None


def save_session(user_uuid, session_id, fields):
    """Upsert the given fields into a session, keeping untouched fields intact."""
    path = _user_file(user_uuid)
    if not path or not session_id or not isinstance(fields, dict):
        return None
    sid = str(session_id).strip()[:MAX_SESSION_ID_CHARS]
    if not sid:
        return None
    with _thread_lock:
        with _FileLock(path + '.lock'):
            sessions = _read_sessions(path)
            session = _find(sessions, sid)
            if session is None:
                session = {
                    'sessionId': sid,
                    'pagePath': '',
                    'pageTitle': '',
                    'messages': [],
                    'apiMessages': [],
                    'reportContext': None,
                    'reportLabel': None,
                    'createdAt': _now_iso(),
                }
                sessions.append(session)
            for key in _ALLOWED_FIELDS:
                if key in fields:
                    session[key] = fields[key]
            session['updatedAt'] = _now_iso()
            _trim(sessions)
            _write_sessions(path, sessions)
            return dict(session)


def list_sessions(user_uuid):
    """Return metadata of sessions that already contain messages (newest first)."""
    path = _user_file(user_uuid)
    if not path:
        return []
    with _thread_lock:
        with _FileLock(path + '.lock'):
            sessions = _read_sessions(path)
    items = []
    for session in sessions:
        if not isinstance(session, dict) or not session.get('sessionId'):
            continue
        messages = _session_messages(session)
        if not messages:
            continue
        items.append({
            'sessionId': session.get('sessionId'),
            'pathname': session.get('pagePath') or '',
            'pageTitle': session.get('pageTitle') or '',
            'messageCount': len(messages),
            'hasReportContext': session.get('reportContext') is not None,
            'updatedAt': session.get('updatedAt') or '',
        })
    items.sort(key=lambda item: item['updatedAt'], reverse=True)
    return items


def get_session_detail(user_uuid, session_id):
    session = get_session(user_uuid, session_id)
    if session is None:
        return None
    return {
        'sessionId': session.get('sessionId'),
        'pathname': session.get('pagePath') or '',
        'pageTitle': session.get('pageTitle') or '',
        'messages': _session_messages(session),
        'apiMessages': session.get('apiMessages')
        if isinstance(session.get('apiMessages'), list) else [],
        'hasReportContext': session.get('reportContext') is not None,
        'updatedAt': session.get('updatedAt') or '',
    }
