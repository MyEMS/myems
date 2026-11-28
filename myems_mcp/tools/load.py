"""Load analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Load". Meter/virtual_meter/offline_meter do not have load endpoints (load is
defined per energy category at the entity level).
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_load",
              description="Query load data for a space (peak/valley analysis across energy categories).")
    async def space_load(space_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_standard_report("space", "load", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_load",
              description="Query load data for equipment.")
    async def equipment_load(equipment_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("equipment", "load", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_load",
              description="Query load data for a tenant.")
    async def tenant_load(tenant_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("tenant", "load", tenant_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_load",
              description="Query load data for a store.")
    async def store_load(store_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_standard_report("store", "load", store_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_load",
              description="Query load data for a shopfloor.")
    async def shopfloor_load(shopfloor_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("shopfloor", "load", shopfloor_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_load",
              description="Query load data for combined equipment.")
    async def combined_equipment_load(combined_equipment_id: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "load", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
