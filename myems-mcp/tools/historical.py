"""Historical and Real-time Data Query Tools for MyEMS MCP Server.

These tools query point time-series data directly from the historical database.
myems-api does not expose a public endpoint for historical point values by
point_id + time range (the internal `query_point_values_batch` helper in
core/utilities.py is only used by entity-keyed reports like /reports/metertrend).
So these three tools retain direct historical_db access (partial refactor).

`return_raw` is accepted as a no-op parameter for signature consistency with
the other data tools — there's no API to bypass since this tool reads DB rows
directly.
"""

from datetime import datetime
from typing import List, Optional, Union

import config as cfg
from db import execute_query, get_historical_db, get_one, get_system_db
from utils.serialization import format_results
from utils.time_utils import local_to_utc


def register_tools(mcp) -> None:
    """Register all historical/real-time data query tools."""

    @mcp.tool(
        name="query_point_values",
        description="Query historical values for a specific point within a time range."
    )
    async def query_point_values(
        point_id: int,
        start_datetime: str,
        end_datetime: str,
        point_type: Optional[str] = None,
        return_raw: bool = False,
    ) -> str:
        """Query historical point values. point_type: 'analog', 'digital', or 'energy'."""
        start_utc = local_to_utc(start_datetime, cfg.utc_offset)
        end_utc = local_to_utc(end_datetime, cfg.utc_offset)

        with get_system_db() as conn:
            point = get_one(conn,
                "SELECT id, name, object_type, units, high_limit, low_limit "
                "FROM tbl_points WHERE id = %s", (point_id,))
            if not point:
                return format_results({"error": f"Point with id {point_id} not found"})

        # tbl_points stores object_type as ANALOG_VALUE / DIGITAL_VALUE / ENERGY_VALUE,
        # while the tool argument accepts the short form (analog/digital/energy).
        pt = str(point_type or point['object_type']).lower()
        if pt.endswith('_value'):
            pt = pt[:-len('_value')]
        table_map = {
            'analog': 'tbl_analog_value',
            'digital': 'tbl_digital_value',
            'energy': 'tbl_energy_value',
        }
        table = table_map.get(pt)
        if not table:
            return format_results({"error": f"Unknown point_type: {pt}"})

        with get_historical_db() as conn:
            rows = execute_query(conn,
                f"SELECT utc_date_time, actual_value "
                f"FROM {table} "
                f"WHERE point_id = %s "
                f"AND utc_date_time >= %s AND utc_date_time < %s "
                f"ORDER BY utc_date_time",
                (point_id, start_utc, end_utc))

            if not rows:
                rows = execute_query(conn,
                    f"SELECT utc_date_time, actual_value "
                    f"FROM {table}_latest "
                    f"WHERE point_id = %s",
                    (point_id,))

        result = {
            "point_id": point_id,
            "point_name": point['name'],
            "point_type": pt,
            "unit": point['units'],
            "start_datetime": start_datetime,
            "end_datetime": end_datetime,
            "values": [
                {"time": str(r['utc_date_time']), "value": float(r['actual_value']) if r['actual_value'] is not None else None}
                for r in rows
            ]
        }
        return format_results(result)

    @mcp.tool(
        name="query_point_latest_value",
        description="Get the latest value for a specific point."
    )
    async def query_point_latest_value(
        point_id: int,
        return_raw: bool = False,
    ) -> str:
        with get_system_db() as conn:
            point = get_one(conn,
                "SELECT id, name, object_type, units FROM tbl_points WHERE id = %s", (point_id,))
            if not point:
                return format_results({"error": f"Point with id {point_id} not found"})

        # Same normalization as query_point_values: ANALOG_VALUE -> analog.
        pt = str(point['object_type']).lower()
        if pt.endswith('_value'):
            pt = pt[:-len('_value')]
        table_map = {
            'analog': 'tbl_analog_value_latest',
            'digital': 'tbl_digital_value_latest',
            'energy': 'tbl_energy_value_latest',
        }
        table = table_map.get(pt)
        if not table:
            return format_results({"error": f"Unknown point_type: {pt}"})

        with get_historical_db() as conn:
            row = get_one(conn,
                f"SELECT utc_date_time, actual_value FROM {table} WHERE point_id = %s",
                (point_id,))

        return format_results({
            "point_id": point_id,
            "point_name": point['name'],
            "point_type": pt,
            "unit": point['units'],
            "latest_value": float(row['actual_value']) if row and row['actual_value'] is not None else None,
            "timestamp": str(row['utc_date_time']) if row else None
        })

    @mcp.tool(
        name="query_point_values_batch",
        description="Query historical values for multiple points at once."
    )
    async def query_point_values_batch(
        point_ids: Union[str, List[int]],
        start_datetime: str,
        end_datetime: str,
        return_raw: bool = False,
    ) -> str:
        """Query values for multiple points. point_ids: JSON array like [1,2,3] or comma-separated string like '1,2,3'."""
        if isinstance(point_ids, (list, tuple)):
            point_id_list = [int(p) for p in point_ids if str(p).strip()]
        elif isinstance(point_ids, str):
            point_id_list = [int(p.strip()) for p in point_ids.split(',') if p.strip()]
        else:
            return format_results({"error": "point_ids must be a JSON array or comma-separated string"})
        if not point_id_list:
            return format_results({"error": "No valid point IDs provided"})

        start_utc = local_to_utc(start_datetime, cfg.utc_offset)
        end_utc = local_to_utc(end_datetime, cfg.utc_offset)

        result = {}
        for pt_type in ['analog', 'digital', 'energy']:
            table_map = {
                'analog': 'tbl_analog_value',
                'digital': 'tbl_digital_value',
                'energy': 'tbl_energy_value',
            }
            table = table_map[pt_type]

            with get_historical_db() as conn:
                placeholders = ','.join(['%s'] * len(point_id_list))
                rows = execute_query(conn,
                    f"SELECT point_id, utc_date_time, actual_value "
                    f"FROM {table} "
                    f"WHERE point_id IN ({placeholders}) "
                    f"AND utc_date_time >= %s AND utc_date_time < %s "
                    f"ORDER BY point_id, utc_date_time",
                    tuple(point_id_list) + (start_utc, end_utc))

            for r in rows:
                pid = r['point_id']
                if pid not in result:
                    result[pid] = []
                result[pid].append({
                    'time': str(r['utc_date_time']),
                    'value': float(r['actual_value']) if r['actual_value'] is not None else None
                })

        return format_results({
            "point_ids": point_id_list,
            "start_datetime": start_datetime,
            "end_datetime": end_datetime,
            "point_values": result
        })
