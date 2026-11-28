"""Trend analysis tools.

Maps to myems-web navigation: Meter Data → "Meter Trend" → /reports/metertrend.
Only meter has a trend endpoint. Returns multi-series trend data (no total_in_category,
no period_type — API determines granularity from the time range).
"""
from myems_mcp.tools._analysis_helpers import query_parallel_arrays


def register_tools(mcp) -> None:

    @mcp.tool(name="meter_trend",
              description="Query trend analysis for a meter (multi-series, no period_type). "
                          "Returns one series per trend metric in the response.")
    async def meter_trend(meter_id: int, start_datetime: str, end_datetime: str,
                           return_raw: bool = False) -> str:
        return query_parallel_arrays("meter", "trend", meter_id,
                                       start_datetime, end_datetime, return_raw)
