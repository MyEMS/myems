"""Efficiency analysis tools.

Maps to myems-web navigation: Space/Equipment/CombinedEquipment → "Efficiency".
Only these three entities have efficiency endpoints (output per unit energy).
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_efficiency",
              description="Query energy efficiency for a space (output per unit energy).")
    async def space_efficiency(space_id: int, start_datetime: str, end_datetime: str,
                                period_type: str = "hourly",
                                return_raw: bool = False) -> str:
        return query_standard_report("space", "efficiency", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_efficiency",
              description="Query energy efficiency for equipment.")
    async def equipment_efficiency(equipment_id: int, start_datetime: str,
                                       end_datetime: str, period_type: str = "hourly",
                                       return_raw: bool = False) -> str:
        return query_standard_report("equipment", "efficiency", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_efficiency",
              description="Query energy efficiency for combined equipment.")
    async def combined_equipment_efficiency(combined_equipment_id: int,
                                                start_datetime: str, end_datetime: str,
                                                period_type: str = "hourly",
                                                return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "efficiency", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
