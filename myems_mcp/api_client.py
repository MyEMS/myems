"""HTTP client for calling myems-api.

GET requests use the long-lived API-KEY header (configured in .env as MYEMS_API_KEY,
created once via myems-admin's 用户管理 → API 密钥 with a 1-year default expiry).

POST/PUT/DELETE requests use a short-lived session (USER-UUID + TOKEN headers,
8h expiry from myems-api's config.session_expires_in_seconds=28800). The MCP
auto-logs in using MYEMS_ADMIN_ACCOUNT + MYEMS_ADMIN_PASSWORD on the first
write call, and on 401 it re-logs in and retries once.
"""
import threading
from datetime import datetime, timedelta
from typing import Any, Dict, Optional

import httpx
import simplejson as json

from myems_mcp import config as cfg
from myems_mcp.exceptions import (
    MyEMSAPIError,
    MyEMSConnectionError,
    MyEMSNotFoundError,
    MyEMSReadOnlyError,
)

_session_lock = threading.Lock()
_session: Optional[Dict[str, Any]] = None  # {uuid, token, expires_at}
_client: Optional[httpx.Client] = None


def _get_client() -> httpx.Client:
    global _client
    if _client is None:
        _client = httpx.Client(timeout=cfg.myems_api_timeout)
    return _client


def _check_read_only() -> None:
    if cfg.is_read_only:
        raise MyEMSReadOnlyError("MCP server is in read-only mode (IS_READ_ONLY=true).")


def _format_dt_local(dt: Any) -> str:
    """Accept ISO string or datetime; return '%Y-%m-%dT%H:%M:%S' local-time string.

    The API expects local time (server-side UTC conversion via config.utc_offset).
    """
    if isinstance(dt, str):
        try:
            dt = datetime.fromisoformat(dt.replace("Z", "+00:00"))
        except ValueError:
            return dt
    if isinstance(dt, datetime):
        return dt.strftime("%Y-%m-%dT%H:%M:%S")
    return str(dt)


def _normalize_params(params: Optional[Dict[str, Any]]) -> Optional[Dict[str, str]]:
    if not params:
        return None
    out: Dict[str, str] = {}
    for k, v in params.items():
        if v is None:
            continue
        if isinstance(v, bool):
            out[k] = "true" if v else "false"
        elif isinstance(v, datetime):
            out[k] = _format_dt_local(v)
        elif isinstance(v, str):
            # _format_dt_local parses ISO strings (incl. date-only like
            # '2026-07-01') and reformats to '%Y-%m-%dT%H:%M:%S' that the API
            # requires. Non-datetime strings come back unchanged (ValueError
            # branch inside _format_dt_local), so it's safe to call on any str.
            out[k] = _format_dt_local(v)
        else:
            out[k] = str(v)
    return out


def get_user_uuid() -> str:
    """Return the admin user UUID, logging in first if needed.

    Some myems-api endpoints (equipment/tenant/store/shopfloor/combined_equipment
    dashboards) require a `useruuid` query parameter in addition to API-KEY auth,
    because they show data scoped to that user.
    """
    _ensure_session()
    return _session["uuid"]  # type: ignore[index]


def _raw_request(
    method: str,
    path: str,
    params: Optional[Dict[str, Any]] = None,
    body: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
) -> httpx.Response:
    url = cfg.myems_api_base_url.rstrip("/") + path
    content = None
    if body is not None:
        content = json.dumps(body, default=str, ensure_ascii=False)
    merged_headers: Dict[str, str] = {"Accept": "application/json"}
    if body is not None:
        merged_headers["Content-Type"] = "application/json"
    if headers:
        merged_headers.update(headers)
    try:
        return _get_client().request(
            method,
            url,
            params=_normalize_params(params),
            content=content,
            headers=merged_headers,
        )
    except httpx.HTTPError as e:
        raise MyEMSConnectionError(f"myems-api unreachable at {url}: {e}")


def _ensure_session() -> None:
    global _session
    with _session_lock:
        if _session and _session["expires_at"] - timedelta(seconds=60) > datetime.utcnow():
            return
        if not cfg.myems_admin_account or not cfg.myems_admin_password:
            raise MyEMSAPIError(
                "Management operation requires MYEMS_ADMIN_ACCOUNT and MYEMS_ADMIN_PASSWORD in .env"
            )
        body = {"data": {"account": cfg.myems_admin_account, "password": cfg.myems_admin_password}}
        resp = _raw_request("PUT", "/users/login", body=body)
        if resp.status_code != 200:
            raise MyEMSAPIError(f"Login failed: {resp.status_code}: {resp.text[:500]}")
        try:
            data = resp.json()
        except Exception:
            raise MyEMSAPIError(f"Login response not JSON: {resp.text[:500]}")
        if "uuid" not in data or "token" not in data:
            raise MyEMSAPIError(f"Login response missing uuid/token: {resp.text[:500]}")
        _session = {
            "uuid": data["uuid"],
            "token": data["token"],
            "expires_at": datetime.utcnow() + timedelta(seconds=cfg.session_refresh_seconds),
        }


def call(
    method: str,
    path: str,
    params: Optional[Dict[str, Any]] = None,
    body: Optional[Dict[str, Any]] = None,
    return_raw: bool = False,
    return_location: bool = False,
) -> Any:
    """Single HTTP entrypoint used by all tools.

    For GET: attaches API-KEY header if configured. Some GET endpoints in myems-api
    use admin_control instead of api_key_control (e.g. /datasources, /points,
    /gateways, /spaces/tree) — these reject API-KEY with 400 INVALID_USER_UUID.
    When admin credentials are configured, the call transparently falls back to
    a session-based retry on 401 or 400 INVALID_USER_UUID.
    For POST/PUT/DELETE: enforces IS_READ_ONLY guard, then lazy-login session, with 401 retry.

    When return_location=True, returns a tuple (body, location) where location is
    the URL path of the newly created resource (e.g. "/spaces/123") or None.
    Used by management create tools to extract the new ID from the Location header.
    """
    method = method.upper()
    global _session

    if method in ("POST", "PUT", "DELETE"):
        _check_read_only()

    headers: Dict[str, str] = {}
    if method == "GET":
        if cfg.myems_api_key:
            headers["API-KEY"] = cfg.myems_api_key
    else:
        _ensure_session()
        headers["USER-UUID"] = _session["uuid"]  # type: ignore[index]
        headers["TOKEN"] = _session["token"]  # type: ignore[index]

    resp = _raw_request(method, path, params=params, body=body, headers=headers)

    # GET endpoints that use admin_control instead of api_key_control (spaces/tree,
    # datasources, points, gateways) reject API-KEY with 400 INVALID_USER_UUID.
    # Also retry on session failure indicators in case the cached session went bad.
    needs_session_retry = (
        method == "GET"
        and cfg.myems_admin_account
        and cfg.myems_admin_password
        and (
            resp.status_code == 401
            or (resp.status_code == 400 and "INVALID_USER_UUID" in resp.text)
            or (resp.status_code == 404 and "ADMINISTRATOR_SESSION_NOT_FOUND" in resp.text)
            or (resp.status_code == 400 and "ADMINISTRATOR_SESSION_TIMEOUT" in resp.text)
        )
    )
    if needs_session_retry:
        with _session_lock:
            _session = None
        _ensure_session()
        headers = {"USER-UUID": _session["uuid"], "TOKEN": _session["token"]}  # type: ignore[index]
        resp = _raw_request(method, path, params=params, body=body, headers=headers)

    # myems-api's admin_control signals session failure via:
    #   401                                   — generic unauthorized (rare)
    #   404 ADMINISTRATOR_SESSION_NOT_FOUND   — token not in tbl_sessions (corrupted/revoked)
    #   400 ADMINISTRATOR_SESSION_TIMEOUT     — session expired
    # All three should trigger re-login + single retry for write methods.
    _session_failure = (
        method in ("POST", "PUT", "DELETE")
        and (
            resp.status_code == 401
            or (resp.status_code == 404 and "ADMINISTRATOR_SESSION_NOT_FOUND" in resp.text)
            or (resp.status_code == 400 and "ADMINISTRATOR_SESSION_TIMEOUT" in resp.text)
        )
    )
    if _session_failure:
        with _session_lock:
            _session = None
        _ensure_session()
        headers["USER-UUID"] = _session["uuid"]  # type: ignore[index]
        headers["TOKEN"] = _session["token"]  # type: ignore[index]
        resp = _raw_request(method, path, params=params, body=body, headers=headers)

    if resp.status_code >= 400:
        text = resp.text[:500]
        if resp.status_code == 404:
            raise MyEMSNotFoundError(f"API {method} {path} returned 404: {text}")
        raise MyEMSAPIError(f"API {method} {path} returned {resp.status_code}: {text}")

    location = resp.headers.get("Location") or resp.headers.get("location")

    if resp.status_code == 204 or not resp.content:
        body_out = None
    else:
        try:
            body_out = resp.json()
        except Exception:
            body_out = None

    if return_location:
        return body_out, location
    return body_out


def extract_id_from_location(location: Optional[str]) -> Optional[int]:
    """Parse the trailing /<id> from a Location header URL like '/spaces/123'."""
    if not location:
        return None
    last = location.rstrip("/").rsplit("/", 1)[-1]
    try:
        return int(last)
    except ValueError:
        return None
