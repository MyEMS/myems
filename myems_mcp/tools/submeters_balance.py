"""Submeters balance analysis tools.

Maps to myems-web navigation: Meter Data → "Master Meter Submeters Balance" →
/reports/metersubmetersbalance. Only meter has this endpoint. Returns the
energy balance between a master meter and its submeters (difference, percentage,
per-timestamp diff series).
"""
from myems_mcp.tools._analysis_helpers import query_submeters_balance


def register_tools(mcp) -> None:

    @mcp.tool(name="meter_submeters_balance",
              description="Query master meter vs submeters balance for a meter. "
                          "Returns master consumption, submeters consumption, difference, "
                          "percentage, and per-timestamp difference series.")
    async def meter_submeters_balance(meter_id: int, start_datetime: str, end_datetime: str,
                                        period_type: str = "hourly",
                                        return_raw: bool = False) -> str:
        return query_submeters_balance(meter_id, start_datetime, end_datetime,
                                         period_type, return_raw)
