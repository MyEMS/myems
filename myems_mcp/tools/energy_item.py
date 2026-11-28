"""Energy Item analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Energy Item Data". Energy items are sub-categories of energy categories
(e.g. electricity → lighting / HVAC / cooking). Only multi-category entities
have energy_item endpoints in myems-api; meter/virtual_meter/offline_meter do not.
"""
from myems_mcp.tools._analysis_helpers import (
    query_all_categories,
    query_category_by_id,
)


def register_tools(mcp) -> None:

    # ==== All energy items ====

    @mcp.tool(name="space_energy_item",
              description="Query energy item consumption for a space across all energy items. "
                          "Returns one time series per energy item.")
    async def space_energy_item(space_id: int, start_datetime: str, end_datetime: str,
                                 period_type: str = "hourly",
                                 return_raw: bool = False) -> str:
        return query_all_categories("space", "energyitem", space_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_energy_item",
              description="Query energy item consumption for equipment across all energy items.")
    async def equipment_energy_item(equipment_id: int, start_datetime: str,
                                      end_datetime: str, period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_all_categories("equipment", "energyitem", equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="tenant_energy_item",
              description="Query energy item consumption for a tenant across all energy items.")
    async def tenant_energy_item(tenant_id: int, start_datetime: str, end_datetime: str,
                                   period_type: str = "hourly",
                                   return_raw: bool = False) -> str:
        return query_all_categories("tenant", "energyitem", tenant_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_energy_item",
              description="Query energy item consumption for a store across all energy items.")
    async def store_energy_item(store_id: int, start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_all_categories("store", "energyitem", store_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_energy_item",
              description="Query energy item consumption for a shopfloor across all energy items.")
    async def shopfloor_energy_item(shopfloor_id: int, start_datetime: str,
                                      end_datetime: str, period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_all_categories("shopfloor", "energyitem", shopfloor_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_energy_item",
              description="Query energy item consumption for combined equipment across all items.")
    async def combined_equipment_energy_item(combined_equipment_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_all_categories("combinedequipment", "energyitem", combined_equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw)

    # ==== Filter to one energy item by ID ====

    @mcp.tool(name="space_energy_item_by_id",
              description="Query energy item consumption for a space filtered to a single energy item.")
    async def space_energy_item_by_id(space_id: int, energy_category_id: int,
                                        start_datetime: str, end_datetime: str,
                                        period_type: str = "hourly",
                                        return_raw: bool = False) -> str:
        return query_category_by_id("space", "energyitem", space_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_energy_item_by_id",
              description="Query energy item consumption for equipment filtered to a single energy item.")
    async def equipment_energy_item_by_id(equipment_id: int, energy_category_id: int,
                                              start_datetime: str, end_datetime: str,
                                              period_type: str = "hourly",
                                              return_raw: bool = False) -> str:
        return query_category_by_id("equipment", "energyitem", equipment_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw)

    @mcp.tool(name="tenant_energy_item_by_id",
              description="Query energy item consumption for a tenant filtered to a single energy item.")
    async def tenant_energy_item_by_id(tenant_id: int, energy_category_id: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_category_by_id("tenant", "energyitem", tenant_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="store_energy_item_by_id",
              description="Query energy item consumption for a store filtered to a single energy item.")
    async def store_energy_item_by_id(store_id: int, energy_category_id: int,
                                        start_datetime: str, end_datetime: str,
                                        period_type: str = "hourly",
                                        return_raw: bool = False) -> str:
        return query_category_by_id("store", "energyitem", store_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="shopfloor_energy_item_by_id",
              description="Query energy item consumption for a shopfloor filtered to a single energy item.")
    async def shopfloor_energy_item_by_id(shopfloor_id: int, energy_category_id: int,
                                              start_datetime: str, end_datetime: str,
                                              period_type: str = "hourly",
                                              return_raw: bool = False) -> str:
        return query_category_by_id("shopfloor", "energyitem", shopfloor_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw)

    @mcp.tool(name="combined_equipment_energy_item_by_id",
              description="Query energy item consumption for combined equipment filtered to a single item.")
    async def combined_equipment_energy_item_by_id(combined_equipment_id: int,
                                                      energy_category_id: int,
                                                      start_datetime: str, end_datetime: str,
                                                      period_type: str = "hourly",
                                                      return_raw: bool = False) -> str:
        return query_category_by_id("combinedequipment", "energyitem",
                                      combined_equipment_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw)
