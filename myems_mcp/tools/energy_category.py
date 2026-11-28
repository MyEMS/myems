"""Energy Category analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Energy Category Data", and Meter/VirtualMeter/OfflineMeter → "Meter Energy" etc.

Single-category entities (meter, virtual_meter, offline_meter) call /reports/{entity}energy
and return one series. Multi-category entities (space, equipment, tenant, store, shopfloor,
combined_equipment) call /reports/{entity}energycategory and return one series per energy
category; the *_by_id variant filters to a single category client-side.
"""
from myems_mcp.tools._analysis_helpers import (
    query_single_category,
    query_all_categories,
    query_category_by_id,
)


def register_tools(mcp) -> None:

    # ==== Single-category entities (meter / virtual_meter / offline_meter) ====

    @mcp.tool(name="meter_energy_category",
              description="Query energy consumption for a specific meter. "
                          "Meter is bound to one energy category; response is one time series. "
                          "Parameters: meter_id, start_datetime, end_datetime (ISO), "
                          "period_type=hourly|daily|weekly|monthly|yearly.")
    async def meter_energy_category(meter_id: int, start_datetime: str, end_datetime: str,
                                     period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_single_category("meter", "energy", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="virtual_meter_energy_category",
              description="Query energy consumption for a specific virtual meter.")
    async def virtual_meter_energy_category(virtual_meter_id: int, start_datetime: str,
                                             end_datetime: str, period_type: str = "hourly",
                                             return_raw: bool = False) -> str:
        return query_single_category("virtualmeter", "energy", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="offline_meter_energy_category",
              description="Query energy consumption for a specific offline meter.")
    async def offline_meter_energy_category(offline_meter_id: int, start_datetime: str,
                                             end_datetime: str, period_type: str = "hourly",
                                             return_raw: bool = False) -> str:
        return query_single_category("offlinemeter", "energy", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    # ==== Multi-category entities — all categories ====

    @mcp.tool(name="space_energy_category",
              description="Query energy consumption for a space across all energy categories. "
                          "Returns one time series per energy category.")
    async def space_energy_category(space_id: int, start_datetime: str, end_datetime: str,
                                     period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_all_categories("space", "energycategory", space_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_energy_category",
              description="Query energy consumption for equipment across all energy categories.")
    async def equipment_energy_category(equipment_id: int, start_datetime: str,
                                          end_datetime: str, period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_all_categories("equipment", "energycategory", equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_energy_category",
              description="Query energy consumption for a tenant across all energy categories.")
    async def tenant_energy_category(tenant_id: int, start_datetime: str, end_datetime: str,
                                       period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_all_categories("tenant", "energycategory", tenant_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_energy_category",
              description="Query energy consumption for a store across all energy categories.")
    async def store_energy_category(store_id: int, start_datetime: str, end_datetime: str,
                                      period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_all_categories("store", "energycategory", store_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_energy_category",
              description="Query energy consumption for a shopfloor across all energy categories.")
    async def shopfloor_energy_category(shopfloor_id: int, start_datetime: str,
                                          end_datetime: str, period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_all_categories("shopfloor", "energycategory", shopfloor_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_energy_category",
              description="Query energy consumption for combined equipment across all categories.")
    async def combined_equipment_energy_category(combined_equipment_id: int,
                                                   start_datetime: str, end_datetime: str,
                                                   period_type: str = "hourly",
                                                   return_raw: bool = False) -> str:
        return query_all_categories("combinedequipment", "energycategory", combined_equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    # ==== Multi-category entities — filter to one category by ID ====

    @mcp.tool(name="space_energy_category_by_id",
              description="Query energy consumption for a space filtered to a single energy category. "
                          "Use list_energy_categories to find the energy_category_id.")
    async def space_energy_category_by_id(space_id: int, energy_category_id: int,
                                            start_datetime: str, end_datetime: str,
                                            period_type: str = "hourly",
                                            return_raw: bool = False) -> str:
        return query_category_by_id("space", "energycategory", space_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_energy_category_by_id",
              description="Query energy consumption for equipment filtered to a single energy category.")
    async def equipment_energy_category_by_id(equipment_id: int, energy_category_id: int,
                                                  start_datetime: str, end_datetime: str,
                                                  period_type: str = "hourly",
                                                  return_raw: bool = False) -> str:
        return query_category_by_id("equipment", "energycategory", equipment_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw)

    @mcp.tool(name="tenant_energy_category_by_id",
              description="Query energy consumption for a tenant filtered to a single energy category.")
    async def tenant_energy_category_by_id(tenant_id: int, energy_category_id: int,
                                              start_datetime: str, end_datetime: str,
                                              period_type: str = "hourly",
                                              return_raw: bool = False) -> str:
        return query_category_by_id("tenant", "energycategory", tenant_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_energy_category_by_id",
              description="Query energy consumption for a store filtered to a single energy category.")
    async def store_energy_category_by_id(store_id: int, energy_category_id: int,
                                            start_datetime: str, end_datetime: str,
                                            period_type: str = "hourly",
                                            return_raw: bool = False) -> str:
        return query_category_by_id("store", "energycategory", store_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_energy_category_by_id",
              description="Query energy consumption for a shopfloor filtered to a single energy category.")
    async def shopfloor_energy_category_by_id(shopfloor_id: int, energy_category_id: int,
                                                  start_datetime: str, end_datetime: str,
                                                  period_type: str = "hourly",
                                                  return_raw: bool = False) -> str:
        return query_category_by_id("shopfloor", "energycategory", shopfloor_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw)

    @mcp.tool(name="combined_equipment_energy_category_by_id",
              description="Query energy consumption for combined equipment filtered to a single category.")
    async def combined_equipment_energy_category_by_id(combined_equipment_id: int,
                                                          energy_category_id: int,
                                                          start_datetime: str, end_datetime: str,
                                                          period_type: str = "hourly",
                                                          return_raw: bool = False) -> str:
        return query_category_by_id("combinedequipment", "energycategory",
                                      combined_equipment_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)
