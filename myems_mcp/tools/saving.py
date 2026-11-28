"""Saving analysis tools.

Maps to myems-web navigation: all 9 entities have "Saving" (space, equipment, meter,
virtual_meter, offline_meter, tenant, store, shopfloor, combined_equipment).
Saving compares base period vs reporting period to show energy savings.
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_saving",
              description="Query energy saving for a space (base period vs reporting period).")
    async def space_saving(space_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("space", "saving", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_saving",
              description="Query energy saving for equipment.")
    async def equipment_saving(equipment_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("equipment", "saving", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="meter_saving",
              description="Query energy saving for a meter.")
    async def meter_saving(meter_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("meter", "saving", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="virtual_meter_saving",
              description="Query energy saving for a virtual meter.")
    async def virtual_meter_saving(virtual_meter_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("virtualmeter", "saving", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="offline_meter_saving",
              description="Query energy saving for an offline meter.")
    async def offline_meter_saving(offline_meter_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("offlinemeter", "saving", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_saving",
              description="Query energy saving for a tenant.")
    async def tenant_saving(tenant_id: int, start_datetime: str, end_datetime: str,
                              period_type: str = "hourly",
                              return_raw: bool = False) -> str:
        return query_standard_report("tenant", "saving", tenant_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_saving",
              description="Query energy saving for a store.")
    async def store_saving(store_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("store", "saving", store_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_saving",
              description="Query energy saving for a shopfloor.")
    async def shopfloor_saving(shopfloor_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("shopfloor", "saving", shopfloor_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_saving",
              description="Query energy saving for combined equipment.")
    async def combined_equipment_saving(combined_equipment_id: int,
                                            start_datetime: str, end_datetime: str,
                                            period_type: str = "hourly",
                                            return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "saving", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
