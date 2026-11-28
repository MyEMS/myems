"""Income analysis tools.

Maps to myems-web navigation: Space/Equipment/CombinedEquipment → "Income".
Only these three entities have income endpoints.
"""
from myems_mcp.tools._analysis_helpers import query_standard_report


def register_tools(mcp) -> None:

    @mcp.tool(name="space_income",
              description="Query income data for a space.")
    async def space_income(space_id: int, start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
        return query_standard_report("space", "income", space_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="equipment_income",
              description="Query income data for equipment.")
    async def equipment_income(equipment_id: int, start_datetime: str,
                                  end_datetime: str, period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
        return query_standard_report("equipment", "income", equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)

    @mcp.tool(name="combined_equipment_income",
              description="Query income data for combined equipment.")
    async def combined_equipment_income(combined_equipment_id: int,
                                              start_datetime: str, end_datetime: str,
                                              period_type: str = "hourly",
                                              return_raw: bool = False) -> str:
        return query_standard_report("combinedequipment", "income", combined_equipment_id,
                                      start_datetime, end_datetime, period_type, return_raw)
