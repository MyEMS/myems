"""Statistics analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Statistics". Meter/virtual_meter/offline_meter do not have statistics endpoints
(statistics requires multi-category aggregation).
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_statistics",
              description="Query statistical summary for a space (mean/median/stddev/variance by category).")
    async def space_statistics(space_id: int, start_datetime: str, end_datetime: str,
                                 period_type: str = "hourly",
                                 return_raw: bool = False) -> str:
        return query_standard_report("space", "statistics", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_statistics",
              description="Query statistical summary for equipment.")
    async def equipment_statistics(equipment_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("equipment", "statistics", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_statistics",
              description="Query statistical summary for a tenant.")
    async def tenant_statistics(tenant_id: int, start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("tenant", "statistics", tenant_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_statistics",
              description="Query statistical summary for a store.")
    async def store_statistics(store_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("store", "statistics", store_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_statistics",
              description="Query statistical summary for a shopfloor.")
    async def shopfloor_statistics(shopfloor_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("shopfloor", "statistics", shopfloor_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_statistics",
              description="Query statistical summary for combined equipment.")
    async def combined_equipment_statistics(combined_equipment_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "statistics", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
