"""MyEMS MCP Server - Main Entry Point.

This module creates and configures the MCP server instance,
registers all tool modules, and starts the server.

Tool organization follows myems-web's navigation structure: one module per
analysis type (energy_category, carbon, cost, dashboard, etc.), with each
module containing all entity-specific variants of that analysis.

Run from this directory: python main.py
"""
import sys

import config as cfg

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
    # Master data and point time-series
    from tools import master_data
    from tools import historical
    # Analysis-type modules (one per myems-web nav analysis type)
    from tools import energy_category
    from tools import energy_item
    from tools import carbon
    from tools import cost
    from tools import dashboard
    from tools import output
    from tools import income
    from tools import efficiency
    from tools import load
    from tools import statistics
    from tools import saving
    from tools import plan
    from tools import prediction
    from tools import batch
    from tools import comparison
    from tools import tracking
    from tools import realtime_monitor
    from tools import trend
    from tools import power_quality
    from tools import submeters_balance
    from tools import bill
    from tools import production
    from tools import environment_monitor

    # Order matters only for log readability; tool registration is name-scoped.
    modules = [
        master_data,
        historical,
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
    print(f"User UUID configured: {bool(cfg.myems_user_uuid)}", file=sys.stderr)
    print(f"Registered {len(modules)} tool modules", file=sys.stderr)
    print("Server ready. Use stdio transport to communicate.", file=sys.stderr)

    mcp.run(transport="stdio")


if __name__ == "__main__":
    main()
