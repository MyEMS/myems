"""Tenant bill analysis tools.

Maps to myems-web navigation: Tenant Data → "Tenant Bill" → /reports/tenantbill.
Only tenant has a bill endpoint. The API hardcodes period_type='daily'
(tariff-based billing is daily granularity). The tool does not expose period_type.
"""
from myems_mcp.tools._analysis_helpers import query_tenant_bill


def register_tools(mcp) -> None:

    @mcp.tool(name="tenant_bill",
              description="Query tenant bill for a date range. The API uses daily granularity "
                          "(period_type is hardcoded internally to 'daily'). "
                          "Returns billing summary, base/reporting period comparison, tariffs.")
    async def tenant_bill(tenant_id: int, start_datetime: str, end_datetime: str,
                            return_raw: bool = False) -> str:
        return query_tenant_bill(tenant_id, start_datetime, end_datetime, return_raw)
