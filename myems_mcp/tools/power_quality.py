"""Power quality analysis tools.

Maps to myems-web navigation: Meter Data → "Power Quality" → /reports/powerquality.
The endpoint has NO entity prefix (just /reports/powerquality, not /reports/meterpowerquality).
Only meter has a power quality endpoint. Returns multi-series (voltage/current/
power factor etc.) over the time range. No period_type.
"""
from myems_mcp.tools._analysis_helpers import query_parallel_arrays


def register_tools(mcp) -> None:

    @mcp.tool(name="meter_power_quality",
              description="Query power quality data for a meter (voltage/current/power factor). "
                          "No period_type. Returns one series per quality metric.")
    async def meter_power_quality(meter_id: int, start_datetime: str, end_datetime: str,
                                    return_raw: bool = False) -> str:
        return query_parallel_arrays("meter", "powerquality", meter_id,
                                       start_datetime, end_datetime, return_raw,
                                       path="/reports/powerquality")
