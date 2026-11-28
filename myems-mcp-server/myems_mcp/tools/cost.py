"""Cost analysis tools.

Maps to myems-web navigation: Space/Equipment/Tenant/Store/Shopfloor/CombinedEquipment
→ "Cost", and Meter/VirtualMeter/OfflineMeter → "Meter Cost" etc.

Endpoint naming: /reports/{entity}cost for both single-category (meter) and
multi-category (space) entities — the response shape differs.

Cost values are tagged with the configured currency unit (CURRENCY_UNIT env var,
default CNY) so callers can distinguish amounts across deployments.
"""
from myems_mcp import config as cfg
from myems_mcp.tools._analysis_helpers import (
    query_single_category,
    query_all_categories,
    query_category_by_id,
)


def register_tools(mcp) -> None:

    total_label = f"total_cost_{cfg.currency_unit.lower()}"
    subtotal_label = total_label

    # ==== Single-category entities ====

    @mcp.tool(name="meter_cost",
              description=f"Query cost data for a specific meter (currency: {cfg.currency_unit}).")
    async def meter_cost(meter_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_single_category("meter", "cost", meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label=total_label)

    @mcp.tool(name="virtual_meter_cost",
              description=f"Query cost data for a specific virtual meter (currency: {cfg.currency_unit}).")
    async def virtual_meter_cost(virtual_meter_id: int, start_datetime: str,
                                   end_datetime: str, period_type: str = "hourly",
                                   return_raw: bool = False) -> str:
        return query_single_category("virtualmeter", "cost", virtual_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label=total_label)

    @mcp.tool(name="offline_meter_cost",
              description=f"Query cost data for a specific offline meter (currency: {cfg.currency_unit}).")
    async def offline_meter_cost(offline_meter_id: int, start_datetime: str,
                                   end_datetime: str, period_type: str = "hourly",
                                   return_raw: bool = False) -> str:
        return query_single_category("offlinemeter", "cost", offline_meter_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      total_label=total_label)

    # ==== Multi-category entities — all categories ====

    @mcp.tool(name="space_cost",
              description=f"Query cost data for a space across all energy categories (currency: {cfg.currency_unit}).")
    async def space_cost(space_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_all_categories("space", "cost", space_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    @mcp.tool(name="equipment_cost",
              description=f"Query cost data for equipment across all energy categories (currency: {cfg.currency_unit}).")
    async def equipment_cost(equipment_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_all_categories("equipment", "cost", equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    @mcp.tool(name="tenant_cost",
              description=f"Query cost data for a tenant across all energy categories (currency: {cfg.currency_unit}).")
    async def tenant_cost(tenant_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_all_categories("tenant", "cost", tenant_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    @mcp.tool(name="store_cost",
              description=f"Query cost data for a store across all energy categories (currency: {cfg.currency_unit}).")
    async def store_cost(store_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False) -> str:
        return query_all_categories("store", "cost", store_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    @mcp.tool(name="shopfloor_cost",
              description=f"Query cost data for a shopfloor across all energy categories (currency: {cfg.currency_unit}).")
    async def shopfloor_cost(shopfloor_id: int, start_datetime: str,
                                end_datetime: str, period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_all_categories("shopfloor", "cost", shopfloor_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    @mcp.tool(name="combined_equipment_cost",
              description=f"Query cost data for combined equipment across all categories (currency: {cfg.currency_unit}).")
    async def combined_equipment_cost(combined_equipment_id: int, start_datetime: str,
                                          end_datetime: str, period_type: str = "hourly",
                                          return_raw: bool = False) -> str:
        return query_all_categories("combinedequipment", "cost", combined_equipment_id,
                                     start_datetime, end_datetime, period_type, return_raw,
                                     subtotal_label=subtotal_label)

    # ==== Multi-category entities — filter to one category by ID ====

    @mcp.tool(name="space_cost_by_id",
              description="Query cost data for a space filtered to a single energy category.")
    async def space_cost_by_id(space_id: int, energy_category_id: int,
                                start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_category_by_id("space", "cost", space_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label=subtotal_label)

    @mcp.tool(name="equipment_cost_by_id",
              description="Query cost data for equipment filtered to a single energy category.")
    async def equipment_cost_by_id(equipment_id: int, energy_category_id: int,
                                        start_datetime: str, end_datetime: str,
                                        period_type: str = "hourly",
                                        return_raw: bool = False) -> str:
        return query_category_by_id("equipment", "cost", equipment_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label=subtotal_label)

    @mcp.tool(name="tenant_cost_by_id",
              description="Query cost data for a tenant filtered to a single energy category.")
    async def tenant_cost_by_id(tenant_id: int, energy_category_id: int,
                                    start_datetime: str, end_datetime: str,
                                    period_type: str = "hourly",
                                    return_raw: bool = False) -> str:
        return query_category_by_id("tenant", "cost", tenant_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label=subtotal_label)

    @mcp.tool(name="store_cost_by_id",
              description="Query cost data for a store filtered to a single energy category.")
    async def store_cost_by_id(store_id: int, energy_category_id: int,
                                  start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_category_by_id("store", "cost", store_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label=subtotal_label)

    @mcp.tool(name="shopfloor_cost_by_id",
              description="Query cost data for a shopfloor filtered to a single energy category.")
    async def shopfloor_cost_by_id(shopfloor_id: int, energy_category_id: int,
                                        start_datetime: str, end_datetime: str,
                                        period_type: str = "hourly",
                                        return_raw: bool = False) -> str:
        return query_category_by_id("shopfloor", "cost", shopfloor_id, energy_category_id,
                                      start_datetime, end_datetime, period_type, return_raw,
                                      subtotal_label=subtotal_label)

    @mcp.tool(name="combined_equipment_cost_by_id",
              description="Query cost data for combined equipment filtered to a single category.")
    async def combined_equipment_cost_by_id(combined_equipment_id: int, energy_category_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_category_by_id("combinedequipment", "cost", combined_equipment_id,
                                      energy_category_id, start_datetime, end_datetime,
                                      period_type, return_raw,
                                      subtotal_label=subtotal_label)
