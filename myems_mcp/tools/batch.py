"""Batch analysis tools.

Maps to myems-web navigation: Space has no batch analysis, but Equipment/Meter/
VirtualMeter/OfflineMeter/Tenant/Store/Shopfloor/CombinedEquipment all do.

Batch endpoints take spaceid (NOT entityid) as the scope parameter and analyze
all entities of that type within the space hierarchy. No period_type parameter
(API uses daily granularity internally).
"""
from myems_mcp.tools._analysis_helpers import query_batch


def register_tools(mcp) -> None:

    @mcp.tool(name="equipment_batch",
              description="Query batch analysis for all equipment in a space hierarchy. "
                          "Parameter is space_id (not equipment_id). No period_type.")
    async def equipment_batch(space_id: int, start_datetime: str, end_datetime: str,
                              return_raw: bool = False) -> str:
        return query_batch("equipment", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="meter_batch",
              description="Query batch analysis for all meters in a space hierarchy. "
                          "Parameter is space_id (not meter_id). No period_type.")
    async def meter_batch(space_id: int, start_datetime: str, end_datetime: str,
                            return_raw: bool = False) -> str:
        return query_batch("meter", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="virtual_meter_batch",
              description="Query batch analysis for all virtual meters in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def virtual_meter_batch(space_id: int, start_datetime: str, end_datetime: str,
                                    return_raw: bool = False) -> str:
        return query_batch("virtualmeter", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="offline_meter_batch",
              description="Query batch analysis for all offline meters in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def offline_meter_batch(space_id: int, start_datetime: str, end_datetime: str,
                                    return_raw: bool = False) -> str:
        return query_batch("offlinemeter", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="tenant_batch",
              description="Query batch analysis for all tenants in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def tenant_batch(space_id: int, start_datetime: str, end_datetime: str,
                            return_raw: bool = False) -> str:
        return query_batch("tenant", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="store_batch",
              description="Query batch analysis for all stores in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def store_batch(space_id: int, start_datetime: str, end_datetime: str,
                          return_raw: bool = False) -> str:
        return query_batch("store", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="shopfloor_batch",
              description="Query batch analysis for all shopfloors in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def shopfloor_batch(space_id: int, start_datetime: str, end_datetime: str,
                                return_raw: bool = False) -> str:
        return query_batch("shopfloor", space_id, start_datetime, end_datetime, return_raw)

    @mcp.tool(name="combined_equipment_batch",
              description="Query batch analysis for all combined equipment in a space hierarchy. "
                          "Parameter is space_id. No period_type.")
    async def combined_equipment_batch(space_id: int, start_datetime: str, end_datetime: str,
                                          return_raw: bool = False) -> str:
        return query_batch("combinedequipment", space_id, start_datetime, end_datetime, return_raw)
