"""Dashboard analysis tools.

Maps to myems-web navigation: each entity's "Dashboard" menu item.

Three parameter patterns in myems-api:
- space_dashboard: takes space_id + time range (entity-specific).
- meter_dashboard: takes space_id + energy_category + time range (shows all meters
  in a space, like meter_tracking — NOT a single meter).
- equipment/tenant/store/shopfloor/combined_equipment dashboards: take only a
  useruuid + time range (show the user's associated entities; no entity_id param).
  The useruuid is auto-fetched from the admin session.
"""
from myems_mcp.tools._analysis_helpers import (
    query_standard_report,
    query_user_scoped_dashboard,
    query_meter_dashboard,
)


def register_tools(mcp) -> None:

    @mcp.tool(name="space_dashboard",
              description="Query dashboard summary for a specific space (energy by category, child spaces).")
    async def space_dashboard(space_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("space", "dashboard", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="meter_dashboard",
              description="Query dashboard summary for ALL meters in a space hierarchy. "
                          "Parameter is space_id (not meter_id) + energy_category ('all' or a category ID). "
                          "Despite the name, this is a space-scoped dashboard, similar to meter_tracking.")
    async def meter_dashboard(space_id: int, energy_category: str = "all",
                                start_datetime: str = "", end_datetime: str = "",
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_meter_dashboard(space_id, energy_category,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_dashboard",
              description="Query dashboard summary for ALL equipment associated with the current user. "
                          "No equipment_id parameter — the API scopes to the user's equipment via useruuid.")
    async def equipment_dashboard(start_datetime: str, end_datetime: str,
                                    period_type: str = "hourly",
                                    return_raw: bool = False) -> str:
        return query_user_scoped_dashboard("equipment", start_datetime, end_datetime,
                                            period_type, return_raw)

    @mcp.tool(name="tenant_dashboard",
              description="Query dashboard summary for ALL tenants associated with the current user.")
    async def tenant_dashboard(start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_user_scoped_dashboard("tenant", start_datetime, end_datetime,
                                            period_type, return_raw)

    @mcp.tool(name="store_dashboard",
              description="Query dashboard summary for ALL stores associated with the current user.")
    async def store_dashboard(start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_user_scoped_dashboard("store", start_datetime, end_datetime,
                                            period_type, return_raw)

    @mcp.tool(name="shopfloor_dashboard",
              description="Query dashboard summary for ALL shopfloors associated with the current user.")
    async def shopfloor_dashboard(start_datetime: str, end_datetime: str,
                                    period_type: str = "hourly",
                                    return_raw: bool = False) -> str:
        return query_user_scoped_dashboard("shopfloor", start_datetime, end_datetime,
                                            period_type, return_raw)

    @mcp.tool(name="combined_equipment_dashboard",
              description="Query dashboard summary for ALL combined equipment associated with the current user.")
    async def combined_equipment_dashboard(start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_user_scoped_dashboard("combinedequipment", start_datetime, end_datetime,
                                            period_type, return_raw)
