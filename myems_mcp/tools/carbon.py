"""Carbon emission analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Carbon", and Meter/VirtualMeter/OfflineMeter → "Meter Carbon" etc.

Endpoint naming: /reports/{entity}carbon for both single-category (meter) and
multi-category (space) entities — the response shape differs.
"""
from myems_mcp.tools._analysis_helpers import (
    query_single_category,
    query_all_categories,
    query_category_by_id,
)


def register_tools(mcp) -> None:

    # ==== Single-category entities ====

    @mcp.tool(name="meter_carbon",
              description="Query carbon emissions for a specific meter.")
    async def meter_carbon(meter_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_single_category("meter", "carbon", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label="total_carbon_emission")

    @mcp.tool(name="virtual_meter_carbon",
              description="Query carbon emissions for a specific virtual meter.")
    async def virtual_meter_carbon(virtual_meter_id: int, start_datetime: str,
                                     end_datetime: str, period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_single_category("virtualmeter", "carbon", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label="total_carbon_emission")

    @mcp.tool(name="offline_meter_carbon",
              description="Query carbon emissions for a specific offline meter.")
    async def offline_meter_carbon(offline_meter_id: int, start_datetime: str,
                                     end_datetime: str, period_type: str = "hourly",
                                     return_raw: bool = False) -> str:
        return query_single_category("offlinemeter", "carbon", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label="total_carbon_emission")

    # ==== Multi-category entities — all categories ====

    @mcp.tool(name="space_carbon",
              description="Query carbon emissions for a space across all energy categories.")
    async def space_carbon(space_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_all_categories("space", "carbon", space_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    @mcp.tool(name="equipment_carbon",
              description="Query carbon emissions for equipment across all energy categories.")
    async def equipment_carbon(equipment_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_all_categories("equipment", "carbon", equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    @mcp.tool(name="tenant_carbon",
              description="Query carbon emissions for a tenant across all energy categories.")
    async def tenant_carbon(tenant_id: int, start_datetime: str, end_datetime: str,
                              period_type: str = "hourly",
                              return_raw: bool = False) -> str:
        return query_all_categories("tenant", "carbon", tenant_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    @mcp.tool(name="store_carbon",
              description="Query carbon emissions for a store across all energy categories.")
    async def store_carbon(store_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_all_categories("store", "carbon", store_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    @mcp.tool(name="shopfloor_carbon",
              description="Query carbon emissions for a shopfloor across all energy categories.")
    async def shopfloor_carbon(shopfloor_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_all_categories("shopfloor", "carbon", shopfloor_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    @mcp.tool(name="combined_equipment_carbon",
              description="Query carbon emissions for combined equipment across all categories.")
    async def combined_equipment_carbon(combined_equipment_id: int, start_datetime: str,
                                          end_datetime: str, period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_all_categories("combinedequipment", "carbon", combined_equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label="total_carbon_emission")

    # ==== Multi-category entities — filter to one category by ID ====

    @mcp.tool(name="space_carbon_by_id",
              description="Query carbon emissions for a space filtered to a single energy category.")
    async def space_carbon_by_id(space_id: int, energy_category_id: int,
                                   start_datetime: str, end_datetime: str,
                                   period_type: str = "hourly",
                                   return_raw: bool = False) -> str:
        return query_category_by_id("space", "carbon", space_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label="total_carbon_emission")

    @mcp.tool(name="equipment_carbon_by_id",
              description="Query carbon emissions for equipment filtered to a single energy category.")
    async def equipment_carbon_by_id(equipment_id: int, energy_category_id: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_category_by_id("equipment", "carbon", equipment_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label="total_carbon_emission")

    @mcp.tool(name="tenant_carbon_by_id",
              description="Query carbon emissions for a tenant filtered to a single energy category.")
    async def tenant_carbon_by_id(tenant_id: int, energy_category_id: int,
                                      start_datetime: str, end_datetime: str,
                                      period_type: str = "hourly",
                                      return_raw: bool = False) -> str:
        return query_category_by_id("tenant", "carbon", tenant_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label="total_carbon_emission")

    @mcp.tool(name="store_carbon_by_id",
              description="Query carbon emissions for a store filtered to a single energy category.")
    async def store_carbon_by_id(store_id: int, energy_category_id: int,
                                    start_datetime: str, end_datetime: str,
                                    period_type: str = "hourly",
                                    return_raw: bool = False) -> str:
        return query_category_by_id("store", "carbon", store_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label="total_carbon_emission")

    @mcp.tool(name="shopfloor_carbon_by_id",
              description="Query carbon emissions for a shopfloor filtered to a single energy category.")
    async def shopfloor_carbon_by_id(shopfloor_id: int, energy_category_id: int,
                                          start_datetime: str, end_datetime: str,
                                          period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_category_by_id("shopfloor", "carbon", shopfloor_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label="total_carbon_emission")

    @mcp.tool(name="combined_equipment_carbon_by_id",
              description="Query carbon emissions for combined equipment filtered to a single category.")
    async def combined_equipment_carbon_by_id(combined_equipment_id: int, energy_category_id: int,
                                                  start_datetime: str, end_datetime: str,
                                                  period_type: str = "hourly",
                                                  return_raw: bool = False) -> str:
        return query_category_by_id("combinedequipment", "carbon", combined_equipment_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw,
                                      subtotal_label="total_carbon_emission")
