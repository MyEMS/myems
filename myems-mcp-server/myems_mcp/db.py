"""MySQL connection helpers for the historical_db direct-access tools.

All other modules call myems-api over HTTP via api_client.call. Only historical.py
(the 3 point time-series tools) keeps direct DB access — myems-api has no public
endpoint that returns historical point values by point_id + time range.

Use format_results from myems_mcp.utils.serialization for JSON output — it has
been moved out of this module so slimming here does not strand callers.
"""

import mysql.connector
from contextlib import contextmanager
from typing import Any, Dict, List, Optional

from myems_mcp import config as cfg
from myems_mcp.exceptions import MyEMSConnectionError


@contextmanager
def get_system_db():
    conn = _connect(cfg.myems_system_db)
    try:
        yield conn
    finally:
        conn.close()


@contextmanager
def get_historical_db():
    conn = _connect(cfg.myems_historical_db)
    try:
        yield conn
    finally:
        conn.close()


def _connect(db_config: dict):
    """Create a database connection with error handling."""
    params = dict(db_config)
    params.setdefault('charset', 'utf8mb4')
    params.setdefault('use_unicode', True)
    try:
        conn = mysql.connector.connect(**params)
        return conn
    except mysql.connector.Error as e:
        raise MyEMSConnectionError(
            f"Failed to connect to database {db_config.get('database', 'unknown')} "
            f"at {db_config.get('host', 'unknown')}:{db_config.get('port', 'unknown')}: {e}"
        )


def execute_query(conn, query: str, params: tuple = ()) -> List[Dict[str, Any]]:
    """Execute a SELECT query and return results as list of dicts."""
    cursor = conn.cursor(dictionary=True)
    try:
        cursor.execute(query, params)
        return cursor.fetchall()
    except mysql.connector.Error as e:
        raise MyEMSConnectionError(f"Query failed: {e}\nQuery: {query[:200]}")
    finally:
        cursor.close()


def get_one(conn, query: str, params: tuple = ()) -> Optional[Dict[str, Any]]:
    """Execute a SELECT query and return a single row or None."""
    rows = execute_query(conn, query, params)
    return rows[0] if rows else None
