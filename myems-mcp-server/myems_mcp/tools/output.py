"""Output analysis tools.

Maps to myems-web navigation: Space/Equipment/CombinedEquipment → "Output".
Only these three entities have output endpoints (production-related outputs).
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_output",
              description="Query production output for a space.")
    async def space_output(space_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("space", "output", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_output",
              description="Query production output for equipment.")
    async def equipment_output(equipment_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("equipment", "output", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_output",
              description="Query production output for combined equipment.")
    async def combined_equipment_output(combined_equipment_id: int,
                                              start_datetime: str, end_datetime: str,
                                              period_type: str = "hourly",
                                              return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "output", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
