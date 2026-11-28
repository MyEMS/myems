"""Comparison analysis tools.

Maps to myems-web navigation: 8 entities have "Comparison" (all except offline_meter):
space, equipment, meter, virtual_meter, tenant, store, shopfloor, combined_equipment.

Comparison takes two entity IDs and a period range. Multi-category entities
(space/equipment/tenant/store/shopfloor/combined_equipment) also need energy_category_id
to scope the comparison; meter/virtual_meter do not (the meter is itself bound
to one category).
"""
from myems_mcp.tools._analysis_helpers import query_comparison


def register_tools(mcp) -> None:

    # ==== Single-category entities — no energy_category_id needed ====

    @mcp.tool(name="meter_comparison",
              description="Compare two meters' energy consumption over a time range. "
                          "Meter is bound to one energy category, so no energy_category_id needed.")
    async def meter_comparison(meter_id_1: int, meter_id_2: int,
                                start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_comparison("meter", meter_id_1, meter_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=None,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="virtual_meter_comparison",
              description="Compare two virtual meters' energy consumption over a time range.")
    async def virtual_meter_comparison(virtual_meter_id_1: int, virtual_meter_id_2: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_comparison("virtualmeter", virtual_meter_id_1, virtual_meter_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=None,
                                  period_type=period_type, return_raw=return_raw)

    # ==== Multi-category entities — energy_category_id required ====

    @mcp.tool(name="space_comparison",
              description="Compare two spaces' consumption for a specific energy category. "
                          "energy_category_id is required (use list_energy_categories to find IDs).")
    async def space_comparison(space_id_1: int, space_id_2: int, energy_category_id: int,
                                start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_comparison("space", space_id_1, space_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="equipment_comparison",
              description="Compare two equipment items' consumption for a specific energy category.")
    async def equipment_comparison(equipment_id_1: int, equipment_id_2: int,
                                      energy_category_id: int,
                                      start_datetime: str, end_datetime: str,
                                      period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_comparison("equipment", equipment_id_1, equipment_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="tenant_comparison",
              description="Compare two tenants' consumption for a specific energy category.")
    async def tenant_comparison(tenant_id_1: int, tenant_id_2: int,
                                  energy_category_id: int,
                                  start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_comparison("tenant", tenant_id_1, tenant_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="store_comparison",
              description="Compare two stores' consumption for a specific energy category.")
    async def store_comparison(store_id_1: int, store_id_2: int,
                                  energy_category_id: int,
                                  start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_comparison("store", store_id_1, store_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="shopfloor_comparison",
              description="Compare two shopfloors' consumption for a specific energy category.")
    async def shopfloor_comparison(shopfloor_id_1: int, shopfloor_id_2: int,
                                      energy_category_id: int,
                                      start_datetime: str, end_datetime: str,
                                      period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_comparison("shopfloor", shopfloor_id_1, shopfloor_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)

    @mcp.tool(name="combined_equipment_comparison",
              description="Compare two combined equipment items' consumption for a specific energy category.")
    async def combined_equipment_comparison(combined_equipment_id_1: int,
                                                combined_equipment_id_2: int,
                                                energy_category_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_comparison("combinedequipment",
                                  combined_equipment_id_1, combined_equipment_id_2,
                                  start_datetime, end_datetime,
                                  energy_category_id=energy_category_id,
                                  period_type=period_type, return_raw=return_raw)
