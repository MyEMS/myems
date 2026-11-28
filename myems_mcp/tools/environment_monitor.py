"""Environment monitor analysis tools.

Maps to myems-web navigation: Space Data → "Environment Monitor" →
/reports/spaceenvironmentmonitor. Note: the API takes sensor_id (not space_id);
a space typically has multiple sensors, so callers usually list_sensors first
then query each sensor's environment data.

time_range accepts '1h' or '24h' (defaults to '1h').
"""
from myems_mcp.tools._analysis_helpers import query_environment_monitor


def register_tools(mcp) -> None:

    @mcp.tool(name="space_environment_monitor",
              description="Query environment monitor data for a sensor (temperature/humidity/etc). "
                          "Parameter is sensor_id (NOT space_id). time_range='1h' or '24h'.")
    async def space_environment_monitor(sensor_id: int, time_range: str = "1h",
                                          return_raw: bool = False) -> str:
        return query_environment_monitor(sensor_id, time_range, return_raw)
