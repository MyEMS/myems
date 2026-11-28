"""Realtime monitoring tools.

Maps to myems-web navigation:
- Meter Data → "Meter Realtime" → /reports/meterrealtime
- (global) → pointrealtime → /reports/pointrealtime

meter_realtime returns live values + recent trend for one meter.
point_realtime returns flat array of latest values across all points (optionally
filtered by data source IDs).
"""
from myems_mcp.tools._analysis_helpers import (
    query_meter_realtime,
    query_point_realtime,
)
from typing import List, Optional


def register_tools(mcp) -> None:

    @mcp.tool(name="meter_realtime",
              description="Query real-time meter readings (live value + recent trend). "
                          "No time range or period_type parameter.")
    async def meter_realtime(meter_id: int, return_raw: bool = False) -> str:
        return query_meter_realtime(meter_id, return_raw)

    @mcp.tool(name="point_realtime",
              description="Query latest values for all points (or filter by data_source_ids). "
                          "Returns flat array of {point_id, value}.")
    async def point_realtime(data_source_ids: Optional[List[int]] = None,
                              return_raw: bool = False) -> str:
        return query_point_realtime(data_source_ids, return_raw)
