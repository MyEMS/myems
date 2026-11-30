"""HTTP client for calling myems-api.

Every request is authenticated with the long-lived API-KEY header configured in
.env as MYEMS_API_KEY (created once via myems-admin's 用户管理 → API 密钥 with a
1-year default expiry). No login/session is involved.

User-scoped dashboards (equipment/tenant/store/shopfloor/combined_equipment) need
a `useruuid` query parameter instead of an entity ID; it is read from
MYEMS_USER_UUID in .env.
"""
from datetime import datetime
from typing import Any, Dict, Optional

import httpx

import config as cfg
from exceptions import (
    MyEMSAPIError,
    MyEMSConnectionError,
    MyEMSNotFoundError,
)

_client: Optional[httpx.Client] = None


def _get_client() -> httpx.Client:
    global _client
    if _client is None:
        _client = httpx.Client(timeout=cfg.myems_api_timeout)
    return _client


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
    """Return the user UUID configured in MYEMS_USER_UUID.

    The equipment/tenant/store/shopfloor/combined_equipment dashboards require a
    `useruuid` query parameter (they show the data associated with that user)
    rather than an entity ID.
    """
    if not cfg.myems_user_uuid:
        raise MyEMSAPIError(
            "This tool requires MYEMS_USER_UUID in .env "
            "(copy the user's UUID from myems-admin's user list)."
        )
    return cfg.myems_user_uuid


def call(
    method: str,
    path: str,
    params: Optional[Dict[str, Any]] = None,
) -> Any:
    """Single HTTP entrypoint used by all tools. Attaches the API-KEY header."""
    url = cfg.myems_api_base_url.rstrip("/") + path
    headers: Dict[str, str] = {"Accept": "application/json"}
    if cfg.myems_api_key:
        headers["API-KEY"] = cfg.myems_api_key

    try:
        resp = _get_client().request(
            method.upper(),
            url,
            params=_normalize_params(params),
            headers=headers,
        )
    except httpx.HTTPError as e:
        raise MyEMSConnectionError(f"myems-api unreachable at {url}: {e}")

    if resp.status_code >= 400:
        text = resp.text[:500]
        if resp.status_code == 404:
            raise MyEMSNotFoundError(f"API {method} {path} returned 404: {text}")
        raise MyEMSAPIError(f"API {method} {path} returned {resp.status_code}: {text}")

    if resp.status_code == 204 or not resp.content:
        return None
    try:
        return resp.json()
    except Exception:
        return None
