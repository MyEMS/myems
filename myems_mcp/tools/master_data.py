"""Master Data Query Tools for MyEMS MCP Server.

These tools provide read-only access to MyEMS master data via the myems-api
REST endpoints. Each tool is a thin wrapper that calls the API and returns
the raw JSON response.
"""

from typing import Optional

from myems_mcp.api_client import call
from myems_mcp.utils.serialization import format_results


def register_tools(mcp) -> None:
    """Register all master data query tools with the MCP server."""

    # =========================================================================
    # Space Tools
    # =========================================================================

    @mcp.tool(
        name="list_spaces",
        description="List all spaces in the MyEMS system. Optionally filter by parent_space_id or search query."
    )
    async def list_spaces(
        parent_space_id: Optional[int] = None,
        q: Optional[str] = None,
    ) -> str:
        params = {}
        if parent_space_id is not None:
            params["parentspaceid"] = parent_space_id
        if q:
            params["name"] = q
        data = call("GET", "/spaces", params=params or None)
        return format_results(data)

    @mcp.tool(
        name="get_space_by_id",
        description="Get detailed information about a specific space by its ID."
    )
    async def get_space_by_id(space_id: int) -> str:
        data = call("GET", f"/spaces/{space_id}")
        return format_results(data)

    @mcp.tool(
        name="get_space_tree",
        description="Get the full space hierarchy tree showing parent-child relationships."
    )
    async def get_space_tree() -> str:
        data = call("GET", "/spaces/tree")
        return format_results(data)

    @mcp.tool(
        name="get_space_meters",
        description="List meters associated with a specific space."
    )
    async def get_space_meters(space_id: int) -> str:
        data = call("GET", f"/spaces/{space_id}/meters")
        return format_results(data)

    @mcp.tool(
        name="get_space_equipment",
        description="List equipment associated with a specific space."
    )
    async def get_space_equipment(space_id: int) -> str:
        data = call("GET", f"/spaces/{space_id}/equipments")
        return format_results(data)

    # =========================================================================
    # Meter Tools
    # =========================================================================

    @mcp.tool(
        name="list_meters",
        description="List all meters. Optionally filter by energy_category_id or search query."
    )
    async def list_meters(
        energy_category_id: Optional[int] = None,
        q: Optional[str] = None,
    ) -> str:
        params = {}
        if energy_category_id is not None:
            params["energycategoryid"] = energy_category_id
        if q:
            params["name"] = q
        data = call("GET", "/meters", params=params or None)
        return format_results(data)

    @mcp.tool(
        name="get_meter_by_id",
        description="Get detailed information about a specific meter by its ID."
    )
    async def get_meter_by_id(meter_id: int) -> str:
        data = call("GET", f"/meters/{meter_id}")
        return format_results(data)

    # =========================================================================
    # Virtual Meter Tools
    # =========================================================================

    @mcp.tool(
        name="list_virtual_meters",
        description="List all virtual meters. Optionally filter by energy_category_id or search query."
    )
    async def list_virtual_meters(
        energy_category_id: Optional[int] = None,
        q: Optional[str] = None,
    ) -> str:
        params = {}
        if energy_category_id is not None:
            params["energycategoryid"] = energy_category_id
        if q:
            params["name"] = q
        data = call("GET", "/virtualmeters", params=params or None)
        return format_results(data)

    @mcp.tool(
        name="get_virtual_meter_by_id",
        description="Get detailed information about a specific virtual meter by its ID."
    )
    async def get_virtual_meter_by_id(virtual_meter_id: int) -> str:
        data = call("GET", f"/virtualmeters/{virtual_meter_id}")
        return format_results(data)

    # =========================================================================
    # Offline Meter Tools
    # =========================================================================

    @mcp.tool(
        name="list_offline_meters",
        description="List all offline meters. Optionally filter by energy_category_id or search query."
    )
    async def list_offline_meters(
        energy_category_id: Optional[int] = None,
        q: Optional[str] = None,
    ) -> str:
        params = {}
        if energy_category_id is not None:
            params["energycategoryid"] = energy_category_id
        if q:
            params["name"] = q
        data = call("GET", "/offlinemeters", params=params or None)
        return format_results(data)

    # =========================================================================
    # Equipment Tools
    # =========================================================================

    @mcp.tool(
        name="list_equipment",
        description="List all equipment. Optionally filter by search query."
    )
    async def list_equipment(q: Optional[str] = None) -> str:
        params = {"name": q} if q else None
        data = call("GET", "/equipments", params=params)
        return format_results(data)

    @mcp.tool(
        name="get_equipment_by_id",
        description="Get detailed information about a specific equipment by its ID."
    )
    async def get_equipment_by_id(equipment_id: int) -> str:
        data = call("GET", f"/equipments/{equipment_id}")
        return format_results(data)

    # =========================================================================
    # Combined Equipment Tools
    # =========================================================================

    @mcp.tool(
        name="list_combined_equipment",
        description="List all combined equipment. Optionally filter by search query."
    )
    async def list_combined_equipment(q: Optional[str] = None) -> str:
        params = {"name": q} if q else None
        data = call("GET", "/combinedequipments", params=params)
        return format_results(data)

    # =========================================================================
    # Tenant Tools
    # =========================================================================

    @mcp.tool(
        name="list_tenants",
        description="List all tenants. Optionally filter by search query."
    )
    async def list_tenants(q: Optional[str] = None) -> str:
        params = {"name": q} if q else None
        data = call("GET", "/tenants", params=params)
        return format_results(data)

    @mcp.tool(
        name="get_tenant_by_id",
        description="Get detailed information about a specific tenant by its ID."
    )
    async def get_tenant_by_id(tenant_id: int) -> str:
        data = call("GET", f"/tenants/{tenant_id}")
        return format_results(data)

    # =========================================================================
    # Shopfloor Tools
    # =========================================================================

    @mcp.tool(
        name="list_shopfloors",
        description="List all shopfloors. Optionally filter by search query."
    )
    async def list_shopfloors(q: Optional[str] = None) -> str:
        params = {"name": q} if q else None
        data = call("GET", "/shopfloors", params=params)
        return format_results(data)

    # =========================================================================
    # Store Tools
    # =========================================================================

    @mcp.tool(
        name="list_stores",
        description="List all stores. Optionally filter by search query."
    )
    async def list_stores(q: Optional[str] = None) -> str:
        params = {"name": q} if q else None
        data = call("GET", "/stores", params=params)
        return format_results(data)

    # =========================================================================
    # Energy Category Tools
    # =========================================================================

    @mcp.tool(
        name="list_energy_categories",
        description="List all energy categories (e.g., Electricity, Water, Gas, etc.)"
    )
    async def list_energy_categories() -> str:
        data = call("GET", "/energycategories")
        return format_results(data)

    @mcp.tool(
        name="get_energy_category_by_id",
        description="Get details of a specific energy category by its ID."
    )
    async def get_energy_category_by_id(energy_category_id: int) -> str:
        data = call("GET", f"/energycategories/{energy_category_id}")
        return format_results(data)

    # =========================================================================
    # Energy Item Tools
    # =========================================================================

    @mcp.tool(
        name="list_energy_items",
        description="List all energy items. Optionally filter by energy_category_id."
    )
    async def list_energy_items(energy_category_id: Optional[int] = None) -> str:
        params = {"energycategoryid": energy_category_id} if energy_category_id is not None else None
        data = call("GET", "/energyitems", params=params)
        return format_results(data)

    # =========================================================================
    # Cost Center Tools
    # =========================================================================

    @mcp.tool(
        name="list_cost_centers",
        description="List all cost centers."
    )
    async def list_cost_centers() -> str:
        data = call("GET", "/costcenters")
        return format_results(data)

    @mcp.tool(
        name="get_cost_center_by_id",
        description="Get details of a specific cost center by its ID."
    )
    async def get_cost_center_by_id(cost_center_id: int) -> str:
        data = call("GET", f"/costcenters/{cost_center_id}")
        return format_results(data)

    # =========================================================================
    # Tariff Tools
    # =========================================================================

    @mcp.tool(
        name="list_tariffs",
        description="List all tariffs. Optionally filter by energy_category_id."
    )
    async def list_tariffs(energy_category_id: Optional[int] = None) -> str:
        params = {"energycategoryid": energy_category_id} if energy_category_id is not None else None
        data = call("GET", "/tariffs", params=params)
        return format_results(data)

    @mcp.tool(
        name="get_tariff_by_id",
        description="Get a tariff by ID (includes time-of-use rates inline when tariff_type='timeofuse')."
    )
    async def get_tariff_by_id(tariff_id: int) -> str:
        data = call("GET", f"/tariffs/{tariff_id}")
        return format_results(data)

    # =========================================================================
    # Emission Factor Tools
    # =========================================================================

    @mcp.tool(
        name="list_emission_factors",
        description="List all carbon dioxide emission factors."
    )
    async def list_emission_factors() -> str:
        data = call("GET", "/emissionfactors")
        return format_results(data)

    # =========================================================================
    # Data Source Tools
    # =========================================================================

    @mcp.tool(
        name="list_data_sources",
        description="List all data sources (connections to data acquisition systems)."
    )
    async def list_data_sources() -> str:
        data = call("GET", "/datasources")
        return format_results(data)

    # =========================================================================
    # Point Tools
    # =========================================================================

    @mcp.tool(
        name="list_points",
        description="List all points. Optionally filter by datasource_id, object_type or search query."
    )
    async def list_points(
        datasource_id: Optional[int] = None,
        object_type: Optional[str] = None,
        q: Optional[str] = None,
    ) -> str:
        params = {}
        if datasource_id is not None:
            params["datasourceid"] = datasource_id
        if object_type:
            params["objecttype"] = object_type
        if q:
            params["name"] = q
        data = call("GET", "/points", params=params or None)
        return format_results(data)

    # =========================================================================
    # Sensor Tools
    # =========================================================================

    @mcp.tool(
        name="list_sensors",
        description="List all sensors."
    )
    async def list_sensors() -> str:
        data = call("GET", "/sensors")
        return format_results(data)

    # =========================================================================
    # Gateway Tools
    # =========================================================================

    @mcp.tool(
        name="list_gateways",
        description="List all gateways."
    )
    async def list_gateways() -> str:
        data = call("GET", "/gateways")
        return format_results(data)

    # =========================================================================
    # Working Calendar Tools
    # =========================================================================

    @mcp.tool(
        name="list_working_calendars",
        description="List all working calendars."
    )
    async def list_working_calendars() -> str:
        data = call("GET", "/workingcalendars")
        return format_results(data)

    # =========================================================================
    # Timezone Tools
    # =========================================================================

    @mcp.tool(
        name="list_timezones",
        description="List all available timezones."
    )
    async def list_timezones() -> str:
        data = call("GET", "/timezones")
        return format_results(data)

    # =========================================================================
    # Contact Tools
    # =========================================================================

    @mcp.tool(
        name="list_contacts",
        description="List all contacts."
    )
    async def list_contacts() -> str:
        data = call("GET", "/contacts")
        return format_results(data)

    # =========================================================================
    # Tenant Type Tools
    # =========================================================================

    @mcp.tool(
        name="list_tenant_types",
        description="List all tenant types."
    )
    async def list_tenant_types() -> str:
        data = call("GET", "/tenanttypes")
        return format_results(data)

    # =========================================================================
    # Store Type Tools
    # =========================================================================

    @mcp.tool(
        name="list_store_types",
        description="List all store types."
    )
    async def list_store_types() -> str:
        data = call("GET", "/storetypes")
        return format_results(data)
