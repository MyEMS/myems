"""Tracking analysis tools.

Maps to myems-web navigation: Equipment and Meter each have a "Tracking" menu item.
- meter_tracking: needs spaceid + energyCategory ('all' or a specific category ID) +
  optional time range.
- equipment_tracking: needs only spaceid (no time range, no energy category).
Both return flat lists (meters[]/equipments[]) showing start/end values + diff.
"""
from myems_mcp.tools._analysis_helpers import (
    query_meter_tracking,
    query_equipment_tracking,
)


def register_tools(mcp) -> None:

    @mcp.tool(name="meter_tracking",
              description="Track meter readings (start/end values and delta) for all meters "
                          "in a space hierarchy. energy_category='all' or a specific category ID.")
    async def meter_tracking(space_id: int, energy_category: str = "all",
                              start_datetime: str = "", end_datetime: str = "",
                              return_raw: bool = False) -> str:
        return query_meter_tracking(space_id, energy_category,
                                      start_datetime or None, end_datetime or None,
                                      return_raw)

    @mcp.tool(name="equipment_tracking",
              description="Track equipment (start/end values and delta) for all equipment "
                          "in a space hierarchy. No time range parameter — API uses default range.")
    async def equipment_tracking(space_id: int, return_raw: bool = False) -> str:
        return query_equipment_tracking(space_id, return_raw)
