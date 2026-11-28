"""MyEMS MCP Server - Main Entry Point.

This module creates and configures the MCP server instance,
registers all tool modules, and starts the server.

Tool organization follows myems-web's navigation structure: one module per
analysis type (energy_category, carbon, cost, dashboard, etc.), with each
module containing all entity-specific variants of that analysis.
"""
import sys

from myems_mcp import config as cfg

try:  # mcp SDK 1.x
    from mcp import FastMCP
except ImportError:  # older 1.x layout
    from mcp.server.fastmcp import FastMCP

# Create the MCP server instance.
# Older 1.x SDKs use `description=`, newer ones (>=1.2.0) use `instructions=`.
_SERVER_INFO = "MyEMS Energy Management System MCP Server."
try:
    mcp = FastMCP("myems-mcp-server", description=_SERVER_INFO)
except TypeError:
    mcp = FastMCP("myems-mcp-server", instructions=_SERVER_INFO)


def main():
    """Main entry point: register tools and start the server."""
    # Master data, CRUD, and historical (kept from prior round)
    from myems_mcp.tools import master_data
    from myems_mcp.tools import historical
    from myems_mcp.tools import management
    # Analysis-type modules (one per myems-web nav analysis type)
    from myems_mcp.tools import energy_category
    from myems_mcp.tools import energy_item
    from myems_mcp.tools import carbon
    from myems_mcp.tools import cost
    from myems_mcp.tools import dashboard
    from myems_mcp.tools import output
    from myems_mcp.tools import income
    from myems_mcp.tools import efficiency
    from myems_mcp.tools import load
    from myems_mcp.tools import statistics
    from myems_mcp.tools import saving
    from myems_mcp.tools import plan
    from myems_mcp.tools import prediction
    from myems_mcp.tools import batch
    from myems_mcp.tools import comparison
    from myems_mcp.tools import tracking
    from myems_mcp.tools import realtime_monitor
    from myems_mcp.tools import trend
    from myems_mcp.tools import power_quality
    from myems_mcp.tools import submeters_balance
    from myems_mcp.tools import bill
    from myems_mcp.tools import production
    from myems_mcp.tools import environment_monitor

    # Order matters only for log readability; tool registration is name-scoped.
    modules = [
        master_data,
        historical,
        management,
        energy_category,
        energy_item,
        carbon,
        cost,
        dashboard,
        output,
        income,
        efficiency,
        load,
        statistics,
        saving,
        plan,
        prediction,
        batch,
        comparison,
        tracking,
        realtime_monitor,
        trend,
        power_quality,
        submeters_balance,
        bill,
        production,
        environment_monitor,
    ]
    for mod in modules:
        mod.register_tools(mcp)

    # Start the server
    print("Starting MyEMS MCP Server...", file=sys.stderr)
    print(f"API base URL: {cfg.myems_api_base_url}", file=sys.stderr)
    print(f"API key configured: {bool(cfg.myems_api_key)}", file=sys.stderr)
    print(f"Read-only mode: {cfg.is_read_only}", file=sys.stderr)
    print(f"Registered {len(modules)} tool modules", file=sys.stderr)
    print("Server ready. Use stdio transport to communicate.", file=sys.stderr)

    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
