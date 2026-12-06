"""AI chat history endpoints (per-user JSON files via ai.chat_store)."""
import falcon
import simplejson as json

from ai import chat_store
from core.useractivity import access_control, api_key_control

_MAX_MESSAGES = 60
_MAX_MESSAGE_CHARS = 32000
_MAX_PATHNAME_CHARS = 255
_MAX_TITLE_CHARS = 255


def _authorize(req):
    if 'API-KEY' not in req.headers or \
            not isinstance(req.headers['API-KEY'], str) or \
            len(str.strip(req.headers['API-KEY'])) == 0:
        access_control(req)
    else:
        api_key_control(req)


def _user_uuid(req):
    headers = req.headers or {}
    value = headers.get('USER-UUID')
    if isinstance(value, str) and value.strip():
        return value.strip()
    return ''


def _read_body(req):
    try:
        raw_json = req.stream.read().decode('utf-8')
        body = json.loads(raw_json)
    except Exception:
        raise falcon.HTTPError(
            status=falcon.HTTP_400,
            title='API.BAD_REQUEST',
            description='API.INVALID_JSON',
        )
    if not isinstance(body, dict):
        raise falcon.HTTPError(
            status=falcon.HTTP_400,
            title='API.BAD_REQUEST',
            description='API.INVALID_JSON',
        )
    return body


def _clean_messages(value):
    if not isinstance(value, list):
        return None
    cleaned = []
    for message in value[:_MAX_MESSAGES]:
        if not isinstance(message, dict):
            continue
        role = message.get('role')
        content = message.get('content')
        if role not in ('user', 'assistant') or not isinstance(content, str):
            continue
        cleaned.append({'role': role, 'content': content[:_MAX_MESSAGE_CHARS]})
    return cleaned


class AIChatSessionCollection:
    @staticmethod
    def on_get(req, resp):
        _authorize(req)
        sessions = chat_store.list_sessions(_user_uuid(req))
        resp.text = json.dumps({'sessions': sessions})
        resp.content_type = 'application/json'


class AIChatSessionItem:
    @staticmethod
    def on_get(req, resp, session_id):
        _authorize(req)
        session = chat_store.get_session_detail(_user_uuid(req), session_id)
        if session is None:
            raise falcon.HTTPError(
                status=falcon.HTTP_404,
                title='API.NOT_FOUND',
                description='API.AI_CHAT_SESSION_NOT_FOUND',
            )
        resp.text = json.dumps(session)
        resp.content_type = 'application/json'

    @staticmethod
    def on_put(req, resp, session_id):
        _authorize(req)
        body = _read_body(req)
        messages = _clean_messages(body.get('messages'))
        if messages is None:
            raise falcon.HTTPError(
                status=falcon.HTTP_400,
                title='API.BAD_REQUEST',
                description='API.INVALID_MESSAGES',
            )
        fields = {'messages': messages}
        api_messages = _clean_messages(body.get('apiMessages'))
        if api_messages is not None:
            fields['apiMessages'] = api_messages
        pathname = body.get('pathname')
        if isinstance(pathname, str):
            fields['pagePath'] = pathname[:_MAX_PATHNAME_CHARS]
        page_title = body.get('pageTitle')
        if isinstance(page_title, str):
            fields['pageTitle'] = page_title[:_MAX_TITLE_CHARS]
        chat_store.save_session(_user_uuid(req), session_id, fields)
        resp.status = falcon.HTTP_204
