"""Plan analysis tools.

Maps to myems-web navigation: all 9 entities have "Plan" (space, equipment, meter,
virtual_meter, offline_meter, tenant, store, shopfloor, combined_equipment).
Plan compares actual consumption against planned/budgeted consumption.
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_plan",
              description="Query planned vs actual energy consumption for a space.")
    async def space_plan(space_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_standard_report("space", "plan", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_plan",
              description="Query planned vs actual energy consumption for equipment.")
    async def equipment_plan(equipment_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("equipment", "plan", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="meter_plan",
              description="Query planned vs actual energy consumption for a meter.")
    async def meter_plan(meter_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_standard_report("meter", "plan", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="virtual_meter_plan",
              description="Query planned vs actual energy consumption for a virtual meter.")
    async def virtual_meter_plan(virtual_meter_id: int, start_datetime: str,
                                     end_datetime: str, period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_standard_report("virtualmeter", "plan", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="offline_meter_plan",
              description="Query planned vs actual energy consumption for an offline meter.")
    async def offline_meter_plan(offline_meter_id: int, start_datetime: str,
                                     end_datetime: str, period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_standard_report("offlinemeter", "plan", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_plan",
              description="Query planned vs actual energy consumption for a tenant.")
    async def tenant_plan(tenant_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("tenant", "plan", tenant_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_plan",
              description="Query planned vs actual energy consumption for a store.")
    async def store_plan(store_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_standard_report("store", "plan", store_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_plan",
              description="Query planned vs actual energy consumption for a shopfloor.")
    async def shopfloor_plan(shopfloor_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("shopfloor", "plan", shopfloor_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_plan",
              description="Query planned vs actual energy consumption for combined equipment.")
    async def combined_equipment_plan(combined_equipment_id: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "plan", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
