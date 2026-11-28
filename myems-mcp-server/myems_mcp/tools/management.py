"""Management (CRUD) Tools for MyEMS MCP Server.

These tools call myems-api's POST/PUT/DELETE endpoints. Write operations
are disabled when IS_READ_ONLY=true (the guard runs inside api_client.call
before any HTTP attempt).

POST endpoints return 201 + a Location header pointing at the new resource
(/spaces/123); the new ID is parsed from that header. PUT/DELETE return 200
with an empty body.

update_space and update_meter use a fetch+merge+PUT pattern because the API
PUT handlers require all fields (no partial update). The user-overridable
fields are merged over the existing record before PUTting.

create_equipment and create_tenant require explicit cost_center_id (and other
IDs) because the API validates them as >0 — the MCP cannot auto-resolve
defaults. The _resolve_default_id helper is dropped.
"""

from typing import Any, Dict, Optional

from myems_mcp.api_client import call, extract_id_from_location
from myems_mcp.exceptions import MyEMSNotFoundError, MyEMSValidationError
from myems_mcp.utils.serialization import format_results


def _link_to_space(space_id: Optional[int], entity_kind: str, entity_id: int) -> None:
    """POST /spaces/{space_id}/{entity_kind}s to link the new entity to a space.

    entity_kind is 'meter' | 'equipment' | 'tenant' (singular). The API body
    shape is {"data": {"<entity_kind>_id": <id>}}.
    """
    if space_id is None:
        return
    if space_id <= 0:
        raise MyEMSValidationError(f"space_id must be > 0, got {space_id}")
    body = {"data": {f"{entity_kind}_id": entity_id}}
    call("POST", f"/spaces/{space_id}/{entity_kind}s", body=body)


def register_tools(mcp) -> None:
    """Register all management CRUD tools."""

    # =========================================================================
    # Space CRUD
    # =========================================================================

    @mcp.tool(
        name="create_space",
        description="Create a new space. Required: name, area, number_of_occupants, "
        "timezone_id, is_input_counted, is_output_counted. The API validates area>0, "
        "number_of_occupants>0, timezone_id>0. parent_space_id defaults to 1 (the root) "
        "to match myems-admin's convention — without a valid parent, the space cannot be "
        "updated later (PUT requires parent_space_id>0)."
    )
    async def create_space(
        name: str,
        area: float = 100.0,
        number_of_occupants: float = 1.0,
        timezone_id: int = 1,
        is_input_counted: bool = True,
        is_output_counted: bool = False,
        parent_space_id: int = 1,
        contact_id: Optional[int] = None,
        cost_center_id: Optional[int] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        description: Optional[str] = None,
    ) -> str:
        if not name or not name.strip():
            raise MyEMSValidationError("Space name is required")
        if area <= 0:
            raise MyEMSValidationError("area must be > 0")
        if number_of_occupants <= 0:
            raise MyEMSValidationError("number_of_occupants must be > 0")
        if timezone_id <= 0:
            raise MyEMSValidationError("timezone_id must be > 0")
        if parent_space_id <= 0:
            raise MyEMSValidationError("parent_space_id must be > 0")

        data: Dict[str, Any] = {
            "name": name.strip(),
            "area": float(area),
            "number_of_occupants": float(number_of_occupants),
            "timezone_id": timezone_id,
            "is_input_counted": is_input_counted,
            "is_output_counted": is_output_counted,
            "parent_space_id": parent_space_id,
        }
        if contact_id is not None:
            data["contact_id"] = contact_id
        if cost_center_id is not None:
            data["cost_center_id"] = cost_center_id
        if latitude is not None:
            data["latitude"] = latitude
        if longitude is not None:
            data["longitude"] = longitude
        if description is not None:
            data["description"] = description.strip()

        _, location = call("POST", "/spaces", body={"data": data}, return_location=True)
        new_id = extract_id_from_location(location)
        return format_results({"id": new_id, "name": name.strip(), "location": location})

    @mcp.tool(
        name="update_space",
        description="Update an existing space. Only the fields you pass are changed; "
        "the others are preserved. Uses fetch+merge+PUT because the API requires all "
        "fields on PUT."
    )
    async def update_space(
        space_id: int,
        name: Optional[str] = None,
        parent_space_id: Optional[int] = None,
        area: Optional[float] = None,
        number_of_occupants: Optional[float] = None,
        timezone_id: Optional[int] = None,
        is_input_counted: Optional[bool] = None,
        is_output_counted: Optional[bool] = None,
        contact_id: Optional[int] = None,
        cost_center_id: Optional[int] = None,
        latitude: Optional[float] = None,
        longitude: Optional[float] = None,
        description: Optional[str] = None,
    ) -> str:
        existing = call("GET", f"/spaces/{space_id}")
        if existing is None:
            raise MyEMSNotFoundError(f"Space with id {space_id} not found")

        merged: Dict[str, Any] = {
            "name": existing["name"],
            "area": float(existing["area"]),
            "number_of_occupants": float(existing["number_of_occupants"]),
            "timezone_id": existing["timezone"]["id"] if isinstance(existing.get("timezone"), dict) else 1,
            "is_input_counted": existing["is_input_counted"],
            "is_output_counted": existing["is_output_counted"],
        }
        ps = existing.get("parent_space_id")
        if isinstance(ps, dict):
            merged["parent_space_id"] = ps["id"]
        elif ps is None:
            # myems-api PUT rejects parent_space_id<=0 or None with INVALID_PARENT_SPACE_ID.
            # Spaces created without a parent (legacy orphans) can't be updated without
            # assigning one. Default to 1 (the root) so updates succeed — this matches
            # myems-admin's convention where every space has at least the root as parent.
            merged["parent_space_id"] = 1
        ct = existing.get("contact")
        if isinstance(ct, dict):
            merged["contact_id"] = ct["id"]
        cc = existing.get("cost_center")
        if isinstance(cc, dict):
            merged["cost_center_id"] = cc["id"]
        if existing.get("latitude") is not None:
            merged["latitude"] = existing["latitude"]
        if existing.get("longitude") is not None:
            merged["longitude"] = existing["longitude"]
        if existing.get("description"):
            merged["description"] = existing["description"]

        if name is not None:
            merged["name"] = name.strip()
        if area is not None:
            merged["area"] = float(area)
        if number_of_occupants is not None:
            merged["number_of_occupants"] = float(number_of_occupants)
        if timezone_id is not None:
            merged["timezone_id"] = timezone_id
        if is_input_counted is not None:
            merged["is_input_counted"] = is_input_counted
        if is_output_counted is not None:
            merged["is_output_counted"] = is_output_counted
        if parent_space_id is not None:
            merged["parent_space_id"] = parent_space_id
        if contact_id is not None:
            merged["contact_id"] = contact_id
        if cost_center_id is not None:
            merged["cost_center_id"] = cost_center_id
        if latitude is not None:
            merged["latitude"] = latitude
        if longitude is not None:
            merged["longitude"] = longitude
        if description is not None:
            merged["description"] = description.strip()

        call("PUT", f"/spaces/{space_id}", body={"data": merged})
        return format_results({"message": "Space updated", "id": space_id})

    @mcp.tool(
        name="delete_space",
        description="Delete a space by its ID. WARNING: cannot be undone. The API "
        "rejects deletion of space id=1 (the root) or any space with child spaces."
    )
    async def delete_space(space_id: int) -> str:
        if space_id == 1:
            raise MyEMSValidationError("Space id=1 (root space) cannot be deleted")
        call("DELETE", f"/spaces/{space_id}")
        return format_results({"message": "Space deleted", "id": space_id})

    # =========================================================================
    # Meter CRUD
    # =========================================================================

    @mcp.tool(
        name="create_meter",
        description="Create a new meter. Required: name, energy_category_id, cost_center_id. "
        "Optional: space_id (links the meter to a space via a second POST), hourly_low_limit, "
        "hourly_high_limit, is_counted, energy_item_id, master_meter_id, description. "
        "The API validates energy_category_id>0 and cost_center_id>0."
    )
    async def create_meter(
        name: str,
        energy_category_id: int,
        cost_center_id: int,
        space_id: Optional[int] = None,
        is_counted: bool = True,
        hourly_low_limit: float = 0.0,
        hourly_high_limit: float = 0.0,
        energy_item_id: Optional[int] = None,
        master_meter_id: Optional[int] = None,
        description: Optional[str] = None,
    ) -> str:
        if not name or not name.strip():
            raise MyEMSValidationError("Meter name is required")
        if energy_category_id <= 0:
            raise MyEMSValidationError("energy_category_id must be > 0")
        if cost_center_id <= 0:
            raise MyEMSValidationError("cost_center_id must be > 0")

        data: Dict[str, Any] = {
            "name": name.strip(),
            "energy_category_id": energy_category_id,
            "is_counted": is_counted,
            "hourly_low_limit": float(hourly_low_limit),
            "hourly_high_limit": float(hourly_high_limit),
            "cost_center_id": cost_center_id,
        }
        if energy_item_id is not None:
            data["energy_item_id"] = energy_item_id
        if master_meter_id is not None:
            data["master_meter_id"] = master_meter_id
        if description is not None:
            data["description"] = description.strip()

        _, location = call("POST", "/meters", body={"data": data}, return_location=True)
        new_id = extract_id_from_location(location)
        if new_id is not None:
            _link_to_space(space_id, "meter", new_id)
        return format_results({"id": new_id, "name": name.strip(), "location": location})

    @mcp.tool(
        name="update_meter",
        description="Update an existing meter. Only the fields you pass are changed; "
        "the others are preserved (energy_category_id, hourly limits, etc.). Uses "
        "fetch+merge+PUT because the API requires all fields on PUT."
    )
    async def update_meter(
        meter_id: int,
        name: Optional[str] = None,
        description: Optional[str] = None,
        is_counted: Optional[bool] = None,
    ) -> str:
        existing = call("GET", f"/meters/{meter_id}")
        if existing is None:
            raise MyEMSNotFoundError(f"Meter with id {meter_id} not found")

        merged: Dict[str, Any] = {
            "name": existing["name"],
            "energy_category_id": existing["energy_category"]["id"] if isinstance(existing.get("energy_category"), dict) else 0,
            "is_counted": existing["is_counted"],
            "hourly_low_limit": float(existing.get("hourly_low_limit") or 0),
            "hourly_high_limit": float(existing.get("hourly_high_limit") or 0),
            "cost_center_id": existing["cost_center"]["id"] if isinstance(existing.get("cost_center"), dict) else 0,
        }
        ei = existing.get("energy_item")
        if isinstance(ei, dict):
            merged["energy_item_id"] = ei["id"]
        mm = existing.get("master_meter")
        if isinstance(mm, dict):
            merged["master_meter_id"] = mm["id"]
        if existing.get("description"):
            merged["description"] = existing["description"]

        if name is not None:
            merged["name"] = name.strip()
        if is_counted is not None:
            merged["is_counted"] = is_counted
        if description is not None:
            merged["description"] = description.strip()

        call("PUT", f"/meters/{meter_id}", body={"data": merged})
        return format_results({"message": "Meter updated", "id": meter_id})

    @mcp.tool(
        name="delete_meter",
        description="Delete a meter by its ID. WARNING: cannot be undone. The API "
        "rejects deletion if the meter is referenced by a space, master meter, or "
        "energy storage container."
    )
    async def delete_meter(meter_id: int) -> str:
        call("DELETE", f"/meters/{meter_id}")
        return format_results({"message": "Meter deleted", "id": meter_id})

    # =========================================================================
    # Equipment CRUD
    # =========================================================================

    @mcp.tool(
        name="create_equipment",
        description="Create a new equipment. Required: name, cost_center_id, "
        "efficiency_indicator (Decimal value, e.g. 1.0). Optional: space_id (links "
        "the equipment to a space via a second POST), is_input_counted, "
        "is_output_counted, svg_id, camera_url, description."
    )
    async def create_equipment(
        name: str,
        cost_center_id: int,
        efficiency_indicator: float,
        space_id: Optional[int] = None,
        is_input_counted: bool = True,
        is_output_counted: bool = False,
        svg_id: Optional[int] = None,
        camera_url: Optional[str] = None,
        description: Optional[str] = None,
    ) -> str:
        if not name or not name.strip():
            raise MyEMSValidationError("Equipment name is required")
        if cost_center_id <= 0:
            raise MyEMSValidationError("cost_center_id must be > 0")
        if efficiency_indicator is None:
            raise MyEMSValidationError("efficiency_indicator is required")

        data: Dict[str, Any] = {
            "name": name.strip(),
            "is_input_counted": is_input_counted,
            "is_output_counted": is_output_counted,
            "cost_center_id": cost_center_id,
            "efficiency_indicator": efficiency_indicator,
        }
        if svg_id is not None:
            data["svg_id"] = svg_id
        if camera_url is not None and camera_url.strip():
            data["camera_url"] = camera_url.strip()
        if description is not None:
            data["description"] = description.strip()

        _, location = call("POST", "/equipments", body={"data": data}, return_location=True)
        new_id = extract_id_from_location(location)
        if new_id is not None:
            _link_to_space(space_id, "equipment", new_id)
        return format_results({"id": new_id, "name": name.strip(), "location": location})

    @mcp.tool(
        name="delete_equipment",
        description="Delete an equipment by its ID. WARNING: cannot be undone."
    )
    async def delete_equipment(equipment_id: int) -> str:
        call("DELETE", f"/equipments/{equipment_id}")
        return format_results({"message": "Equipment deleted", "id": equipment_id})

    # =========================================================================
    # Tenant CRUD
    # =========================================================================

    @mcp.tool(
        name="create_tenant",
        description="Create a new tenant. Required: name, tenant_type_id, contact_id, "
        "cost_center_id, space_id (links tenant to a space), buildings, floors, rooms, "
        "area, lease_number, lease_start_datetime, lease_end_datetime (ISO format "
        "'YYYY-MM-DDTHH:MM:SS' local time). Optional: is_input_counted, is_key_tenant, "
        "is_in_lease, description. The API validates all ID fields >0 and lease "
        "datetime format."
    )
    async def create_tenant(
        name: str,
        tenant_type_id: int,
        contact_id: int,
        cost_center_id: int,
        space_id: int,
        buildings: str,
        floors: str,
        rooms: str,
        area: float,
        lease_number: str,
        lease_start_datetime: str,
        lease_end_datetime: str,
        is_input_counted: bool = True,
        is_key_tenant: bool = False,
        is_in_lease: bool = True,
        description: Optional[str] = None,
    ) -> str:
        if not name or not name.strip():
            raise MyEMSValidationError("Tenant name is required")
        if tenant_type_id <= 0:
            raise MyEMSValidationError("tenant_type_id must be > 0")
        if contact_id <= 0:
            raise MyEMSValidationError("contact_id must be > 0")
        if cost_center_id <= 0:
            raise MyEMSValidationError("cost_center_id must be > 0")
        if space_id <= 0:
            raise MyEMSValidationError("space_id must be > 0")
        for field, val in [("buildings", buildings), ("floors", floors), ("rooms", rooms), ("lease_number", lease_number)]:
            if not val or not str(val).strip():
                raise MyEMSValidationError(f"{field} must be a non-empty string")
        if area <= 0:
            raise MyEMSValidationError("area must be > 0")

        data: Dict[str, Any] = {
            "name": name.strip(),
            "buildings": buildings.strip(),
            "floors": floors.strip(),
            "rooms": rooms.strip(),
            "area": float(area),
            "tenant_type_id": tenant_type_id,
            "is_input_counted": is_input_counted,
            "is_key_tenant": is_key_tenant,
            "lease_number": lease_number.strip(),
            "is_in_lease": is_in_lease,
            "lease_start_datetime": lease_start_datetime,
            "lease_end_datetime": lease_end_datetime,
            "contact_id": contact_id,
            "cost_center_id": cost_center_id,
        }
        if description is not None:
            data["description"] = description.strip()

        _, location = call("POST", "/tenants", body={"data": data}, return_location=True)
        new_id = extract_id_from_location(location)
        if new_id is not None:
            _link_to_space(space_id, "tenant", new_id)
        return format_results({"id": new_id, "name": name.strip(), "location": location})

    @mcp.tool(
        name="delete_tenant",
        description="Delete a tenant by its ID. WARNING: cannot be undone."
    )
    async def delete_tenant(tenant_id: int) -> str:
        call("DELETE", f"/tenants/{tenant_id}")
        return format_results({"message": "Tenant deleted", "id": tenant_id})
