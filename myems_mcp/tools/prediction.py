"""Prediction analysis tools.

Maps to myems-web navigation: all 9 entities have "Prediction" (space, equipment,
meter, virtual_meter, offline_meter, tenant, store, shopfloor, combined_equipment).
Prediction forecasts future consumption based on historical patterns.
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_prediction",
              description="Query energy consumption prediction for a space (forecast based on history).")
    async def space_prediction(space_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("space", "prediction", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_prediction",
              description="Query energy consumption prediction for equipment.")
    async def equipment_prediction(equipment_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("equipment", "prediction", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="meter_prediction",
              description="Query energy consumption prediction for a meter.")
    async def meter_prediction(meter_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("meter", "prediction", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="virtual_meter_prediction",
              description="Query energy consumption prediction for a virtual meter.")
    async def virtual_meter_prediction(virtual_meter_id: int, start_datetime: str,
                                            end_datetime: str, period_type: str = "hourly",
                                            return_raw: bool = False) -> str:
        return query_standard_report("virtualmeter", "prediction", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="offline_meter_prediction",
              description="Query energy consumption prediction for an offline meter.")
    async def offline_meter_prediction(offline_meter_id: int, start_datetime: str,
                                            end_datetime: str, period_type: str = "hourly",
                                            return_raw: bool = False) -> str:
        return query_standard_report("offlinemeter", "prediction", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_prediction",
              description="Query energy consumption prediction for a tenant.")
    async def tenant_prediction(tenant_id: int, start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("tenant", "prediction", tenant_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_prediction",
              description="Query energy consumption prediction for a store.")
    async def store_prediction(store_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("store", "prediction", store_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_prediction",
              description="Query energy consumption prediction for a shopfloor.")
    async def shopfloor_prediction(shopfloor_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("shopfloor", "prediction", shopfloor_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_prediction",
              description="Query energy consumption prediction for combined equipment.")
    async def combined_equipment_prediction(combined_equipment_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "prediction", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
