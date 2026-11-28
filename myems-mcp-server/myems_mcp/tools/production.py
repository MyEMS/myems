"""Production analysis tools.

Maps to myems-web navigation: Space Data has two production menu items:
- "Enter Production" → /reports/enterproduction (record production entries)
- "Space Production" → /reports/spaceproduction (analyze production over time)

Both take space_id + product_id. space_production also supports period_type
and an optional base period for comparison; enter_production is simpler
(no period_type, no base period — just reporting period entries).
"""
from myems_mcp.tools._analysis_helpers import (
    query_space_production,
    query_enter_production,
)


def register_tools(mcp) -> None:

    @mcp.tool(name="space_production",
              description="Query space production analysis (output by product). "
                          "Supports base period comparison. period_type defaults to monthly.")
    async def space_production(space_id: int, product_id: int,
                                start_datetime: str, end_datetime: str,
                                period_type: str = "monthly",
                                base_start: str = "", base_end: str = "",
                                return_raw: bool = False) -> str:
        return query_space_production(space_id, product_id,
                                        start_datetime, end_datetime, period_type,
                                        base_start or None, base_end or None,
                                        return_raw)

    @mcp.tool(name="enter_production",
              description="Query entered production records for a space + product. "
                          "No period_type or base period — returns reporting period entries only.")
    async def enter_production(space_id: int, product_id: int,
                                start_datetime: str, end_datetime: str,
                                return_raw: bool = False) -> str:
        return query_enter_production(space_id, product_id,
                                        start_datetime, end_datetime, return_raw)
