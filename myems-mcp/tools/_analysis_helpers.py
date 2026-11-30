"""Generic helpers for /reports/* endpoints.

myems-api's /reports/* endpoints share a small set of response shapes. These
helpers cover each shape so analysis modules stay thin: each tool function
just picks the right helper and the right entity_kind/analysis_type strings.

Shapes:
1. Single category time series  — {reporting_period: {total_in_category, timestamps[], values[]}}
   Used by: meter/virtualmeter/offlinemeter × energy/carbon/cost
2. Multi-category time series    — {reporting_period: {names[], energy_category_ids[], units[],
                                                    subtotals[], timestamps[2D], values[2D]}}
   Used by: space/equipment/tenant/store/shopfloor/combinedequipment × energycategory/energyitem/carbon/cost
3. Parallel arrays time series  — {reporting_period: {names[], timestamps[2D], values[2D]}}
   Used by: metertrend, powerquality
4. Realtime                     — {energy_value: {name, timestamps[], values[]}, parameters: {...}}
   Used by: meterrealtime
5. Flat list                     — meters[]/equipments[]/pure array (no reporting_period wrapper)
   Used by: metertracking, equipmenttracking, meterbatch, equipmentbatch, pointrealtime
6. Submeters balance            — {reporting_period: {master_meter_consumption_in_category,
                                                       submeters_consumption_in_category,
                                                       difference_in_category, percentage_difference,
                                                       timestamps[], difference_values[]}}
7. Comparison (2 entities)       — {reporting_period: {...}, compared_end_entities: [...]}
8. Dashboard / output / income / efficiency / load / statistics / saving / plan / prediction
                                  — mostly standard reporting_period shape with varying inner keys

Set return_raw=True on any helper to receive the full API JSON response.
"""
import simplejson as json
from typing import Any, Dict, List, Optional

from api_client import call
from exceptions import MyEMSNotFoundError, MyEMSValidationError
from utils.serialization import format_results

PERIOD_TYPES = ('hourly', 'daily', 'weekly', 'monthly', 'yearly')


def _validate_period(period_type: str) -> None:
    if period_type not in PERIOD_TYPES:
        raise MyEMSValidationError(
            f"Invalid period_type: {period_type}. Must be one of {PERIOD_TYPES}")


def _num(v: Any) -> Optional[float]:
    return float(v) if v is not None else None


def _pairs(timestamps: List, values: List) -> List[Dict[str, Any]]:
    """Zip timestamps+values into [{start_datetime_utc, actual_value}]."""
    return [
        {"start_datetime_utc": str(t), "actual_value": _num(v)}
        for t, v in zip(timestamps or [], values or [])
    ]


def _build_params(entity_kind: str, entity_id: int,
                  start_datetime: Optional[str], end_datetime: Optional[str],
                  period_type: Optional[str] = None,
                  include_period_type: bool = True,
                  extra: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Build query params for standard /reports/{entity}{analysis} endpoints."""
    params: Dict[str, Any] = {f"{entity_kind}id": entity_id}
    if include_period_type and period_type is not None:
        params["periodtype"] = period_type
    if start_datetime is not None:
        params["reportingperiodstartdatetime"] = start_datetime
    if end_datetime is not None:
        params["reportingperiodenddatetime"] = end_datetime
    params["quickmode"] = "true"
    if extra:
        params.update(extra)
    return params


# ============================================================================
# Shape 1: Single category time series
# ============================================================================

def query_single_category(entity_kind: str, analysis_type: str,
                          entity_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False,
                          total_label: str = "total") -> str:
    """Call /reports/{entity_kind}{analysis_type} and shape single-category response.

    Used by: meter/virtualmeter/offlinemeter × energy/carbon/cost.
    """
    _validate_period(period_type)
    params = _build_params(entity_kind, entity_id, start_datetime, end_datetime, period_type)
    data = call("GET", f"/reports/{entity_kind}{analysis_type}", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    total = rp.get("total_in_category")
    timestamps = rp.get("timestamps", []) or []
    values = rp.get("values", []) or []
    return format_results({
        f"{entity_kind}_id": entity_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        total_label: _num(total),
        "data": _pairs(timestamps, values),
    })


# ============================================================================
# Shape 2: Multi-category time series (all categories)
# ============================================================================

def query_all_categories(entity_kind: str, analysis_type: str,
                          entity_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False,
                          subtotal_label: str = "total") -> str:
    """Call /reports/{entity_kind}{analysis_type} (multi-category) and return all categories.

    Used by: space/equipment/tenant/store/shopfloor/combinedequipment ×
             energycategory/energyitem/carbon/cost.
    """
    _validate_period(period_type)
    params = _build_params(entity_kind, entity_id, start_datetime, end_datetime, period_type)
    data = call("GET", f"/reports/{entity_kind}{analysis_type}", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    names = rp.get("names", []) or []
    units = rp.get("units", []) or []
    subtotals = rp.get("subtotals", []) or []
    timestamps_arr = rp.get("timestamps", []) or []
    values_arr = rp.get("values", []) or []

    # Energy-item reports are keyed by energy_item_ids; energy_category_ids is
    # only the item's parent category and repeats across items (keying by it
    # would overwrite series). All other multi-category reports are keyed by
    # energy_category_ids.
    if analysis_type == "energyitem":
        ids = rp.get("energy_item_ids", []) or []
        parent_cat_ids = rp.get("energy_category_ids", []) or []
        energy_items: Dict[Any, Dict[str, Any]] = {}
        for i, item_id in enumerate(ids):
            ts = timestamps_arr[i] if i < len(timestamps_arr) else []
            vs = values_arr[i] if i < len(values_arr) else []
            energy_items[item_id] = {
                "energy_item_id": item_id,
                "energy_item_name": names[i] if i < len(names) else f"Energy item {item_id}",
                "energy_category_id": parent_cat_ids[i] if i < len(parent_cat_ids) else None,
                "unit_of_measure": units[i] if i < len(units) else "",
                subtotal_label: _num(subtotals[i]) if i < len(subtotals) and subtotals[i] is not None else None,
                "data": _pairs(ts, vs),
            }
        return format_results({
            f"{entity_kind}_id": entity_id,
            "period_type": period_type,
            "start_datetime": start_datetime,
            "end_datetime": end_datetime,
            "energy_items": energy_items,
        })

    cat_ids = rp.get("energy_category_ids", []) or []
    energy_categories: Dict[Any, Dict[str, Any]] = {}
    for i, cat_id in enumerate(cat_ids):
        ts = timestamps_arr[i] if i < len(timestamps_arr) else []
        vs = values_arr[i] if i < len(values_arr) else []
        energy_categories[cat_id] = {
            "energy_category_name": names[i] if i < len(names) else f"Category {cat_id}",
            "unit_of_measure": units[i] if i < len(units) else "",
            subtotal_label: _num(subtotals[i]) if i < len(subtotals) and subtotals[i] is not None else None,
            "data": _pairs(ts, vs),
        }
    return format_results({
        f"{entity_kind}_id": entity_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "energy_categories": energy_categories,
    })


def query_category_by_id(entity_kind: str, analysis_type: str,
                          entity_id: int, target_id: int,
                          start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False,
                          subtotal_label: str = "total") -> str:
    """Multi-category endpoint filtered to one category or energy item (client-side).

    For analysis_type='energyitem' the filter key is the energy item ID and the
    output carries energy_item_id / energy_item_name / energy_category_id; for
    other analyses it filters by energy_category_id.

    Calls query_all_categories with return_raw=False so it returns the formatted
    response, then filters to the requested ID. If the API returns no data for
    the time range, raises MyEMSNotFoundError listing the available IDs.

    Note: JSON serialization converts dict int keys to strings, so we look up
    by both int and str forms of the ID.
    """
    if return_raw:
        return query_all_categories(
            entity_kind, analysis_type, entity_id, start_datetime, end_datetime,
            period_type, return_raw=True, subtotal_label=subtotal_label)
    formatted_str = query_all_categories(
        entity_kind, analysis_type, entity_id, start_datetime, end_datetime,
        period_type, return_raw=False, subtotal_label=subtotal_label)
    data = json.loads(formatted_str)
    is_energy_item = analysis_type == "energyitem"
    group_key = "energy_items" if is_energy_item else "energy_categories"
    cats = data.get(group_key, {})
    # JSON serialization makes dict keys strings — try both int and str forms
    cat = cats.get(target_id) or cats.get(str(target_id))
    if cat is None:
        raise MyEMSNotFoundError(
            f"{'energy_item_id' if is_energy_item else 'energy_category_id'} {target_id} "
            f"not in {analysis_type} results for {entity_kind} {entity_id}; "
            f"available: {list(cats.keys())}")

    result = {
        f"{entity_kind}_id": entity_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "unit_of_measure": cat.get("unit_of_measure"),
        subtotal_label: cat.get(subtotal_label),
        "data": cat.get("data", []),
    }
    if is_energy_item:
        result["energy_item_id"] = target_id
        result["energy_item_name"] = cat.get("energy_item_name")
        result["energy_category_id"] = cat.get("energy_category_id")
    else:
        result["energy_category_id"] = target_id
        result["energy_category_name"] = cat.get("energy_category_name")
    return format_results(result)


# ============================================================================
# Shape 3: Parallel arrays time series (no period_type)
# ============================================================================

def query_parallel_arrays(entity_kind: str, analysis_type: str,
                           entity_id: int, start_datetime: str, end_datetime: str,
                           return_raw: bool = False,
                           path: Optional[str] = None) -> str:
    """Call /reports/{entity_kind}{analysis_type} (or override path) with parallel-arrays shape.

    Used by: metertrend (path /reports/metertrend), powerquality (path /reports/powerquality —
    no entity prefix, hence the path override).
    """
    params = _build_params(entity_kind, entity_id, start_datetime, end_datetime,
                            include_period_type=False)
    url = path or f"/reports/{entity_kind}{analysis_type}"
    data = call("GET", url, params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    names = rp.get("names", []) or []
    timestamps_arr = rp.get("timestamps", []) or []
    values_arr = rp.get("values", []) or []
    series = []
    for i, name in enumerate(names):
        ts = timestamps_arr[i] if i < len(timestamps_arr) else []
        vs = values_arr[i] if i < len(values_arr) else []
        series.append({"name": name, "data": _pairs(ts, vs)})
    return format_results({
        f"{entity_kind}_id": entity_id,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "series": series,
    })


# ============================================================================
# Shape 4: Realtime (meterrealtime)
# ============================================================================

def query_meter_realtime(meter_id: int, return_raw: bool = False) -> str:
    """Call /reports/meterrealtime — no period_type, no time range."""
    params = {"meterid": meter_id, "quickmode": "true"}
    data = call("GET", "/reports/meterrealtime", params=params)
    if return_raw:
        return format_results(data)
    ev = data.get("energy_value", {}) if isinstance(data, dict) else {}
    return format_results({
        "meter_id": meter_id,
        "meter_name": ev.get("name"),
        "data": _pairs(ev.get("timestamps", []) or [], ev.get("values", []) or []),
        "parameters": data.get("parameters", {}) if isinstance(data, dict) else {},
    })


def query_point_realtime(data_source_ids: Optional[List[int]] = None,
                         return_raw: bool = False) -> str:
    """Call /reports/pointrealtime — returns flat array of {point_id, value}."""
    extra = {"data_source_ids": ",".join(str(i) for i in data_source_ids)} if data_source_ids else None
    params = dict(extra) if extra else None
    data = call("GET", "/reports/pointrealtime", params=params)
    if return_raw:
        return format_results(data)
    if isinstance(data, list):
        return format_results({"points": data})
    return format_results(data)


# ============================================================================
# Shape 5: Flat list (tracking/batch)
# ============================================================================

def query_flat_list(analysis_type: str, params: Dict[str, Any],
                    list_key: Optional[str] = None,
                    return_raw: bool = False) -> str:
    """Call /reports/{analysis_type} and return a flat list shape.

    list_key: the top-level key holding the list (e.g. 'meters', 'equipments').
    If None, the response is treated as a bare array.
    """
    data = call("GET", f"/reports/{analysis_type}", params=params or None)
    if return_raw:
        return format_results(data)
    if list_key is None:
        if isinstance(data, list):
            return format_results({"items": data})
        return format_results(data)
    items = data.get(list_key, []) if isinstance(data, dict) else []
    return format_results({list_key: items})


def query_meter_tracking(space_id: int, energy_category: str = "all",
                         start_datetime: Optional[str] = None,
                         end_datetime: Optional[str] = None,
                         return_raw: bool = False) -> str:
    """Call /reports/metertracking — needs spaceid + energyCategory."""
    params: Dict[str, Any] = {"spaceid": space_id, "energyCategory": energy_category}
    if start_datetime:
        params["reportingperiodstartdatetime"] = start_datetime
    if end_datetime:
        params["reportingperiodenddatetime"] = end_datetime
    params["quickmode"] = "true"
    return query_flat_list("metertracking", params, list_key="meters",
                            return_raw=return_raw)


def query_equipment_tracking(space_id: int, return_raw: bool = False) -> str:
    """Call /reports/equipmenttracking — needs only spaceid."""
    params: Dict[str, Any] = {"spaceid": space_id, "quickmode": "true"}
    return query_flat_list("equipmenttracking", params, list_key="equipments",
                            return_raw=return_raw)


def query_batch(entity_kind: str, space_id: int,
                start_datetime: str, end_datetime: str,
                return_raw: bool = False) -> str:
    """Call /reports/{entity_kind}batch — parameter is spaceid, not entityid."""
    params = {
        "spaceid": space_id,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    list_key = "meters" if entity_kind in ("meter", "virtualmeter", "offlinemeter") else "equipments"
    return query_flat_list(f"{entity_kind}batch", params, list_key=list_key,
                            return_raw=return_raw)


# ============================================================================
# Shape 6: Submeters balance
# ============================================================================

def query_submeters_balance(meter_id: int, start_datetime: str, end_datetime: str,
                             period_type: str = "hourly",
                             return_raw: bool = False) -> str:
    """Call /reports/metersubmetersbalance."""
    _validate_period(period_type)
    params = _build_params("meter", meter_id, start_datetime, end_datetime, period_type)
    data = call("GET", "/reports/metersubmetersbalance", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    return format_results({
        "meter_id": meter_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "master_meter_consumption_in_category": _num(rp.get("master_meter_consumption_in_category")),
        "submeters_consumption_in_category": _num(rp.get("submeters_consumption_in_category")),
        "difference_in_category": _num(rp.get("difference_in_category")),
        "percentage_difference": _num(rp.get("percentage_difference")),
        "data": _pairs(rp.get("timestamps", []) or [],
                       rp.get("difference_values", []) or []),
    })


# ============================================================================
# Shape 7: Comparison (2 entities)
# ============================================================================

def query_comparison(entity_kind: str, entity_id_1: int, entity_id_2: int,
                     start_datetime: str, end_datetime: str,
                     energy_category_id: Optional[int] = None,
                     period_type: str = "hourly",
                     return_raw: bool = False) -> str:
    """Call /reports/{entity_kind}comparison — takes {entity}id1 + {entity}id2.

    space/equipment/tenant/store/shopfloor/combinedequipment comparison also requires
    energycategoryid. meter/virtualmeter comparison does not (the meter is itself
    bound to one category).
    """
    _validate_period(period_type)
    params: Dict[str, Any] = {
        f"{entity_kind}id1": entity_id_1,
        f"{entity_kind}id2": entity_id_2,
        "periodtype": period_type,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    if energy_category_id is not None:
        params["energycategoryid"] = energy_category_id
    data = call("GET", f"/reports/{entity_kind}comparison", params=params)
    if return_raw:
        return format_results(data)
    return format_results({
        f"{entity_kind}_id_1": entity_id_1,
        f"{entity_kind}_id_2": entity_id_2,
        "energy_category_id": energy_category_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": data.get("reporting_period", {}) if isinstance(data, dict) else {},
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
        "compared_end_entities": data.get("compared_end_entities", []) if isinstance(data, dict) else [],
    })


# ============================================================================
# Shape 8: Standard time-series with varying inner keys
# (output/income/efficiency/load/statistics/saving/plan/prediction/dashboard)
# ============================================================================

def query_standard_report(entity_kind: str, analysis_type: str,
                          entity_id: int, start_datetime: str, end_datetime: str,
                          period_type: str = "hourly",
                          return_raw: bool = False,
                          extra_params: Optional[Dict[str, Any]] = None) -> str:
    """Call /reports/{entity_kind}{analysis_type} and return a lightly-shaped response.

    For analysis types where the response shape varies (output, income, efficiency,
    load, statistics, saving, plan, prediction, dashboard), we just extract
    reporting_period + base_period and let the AI inspect the raw inner fields.
    """
    _validate_period(period_type)
    params = _build_params(entity_kind, entity_id, start_datetime, end_datetime,
                            period_type, extra=extra_params)
    data = call("GET", f"/reports/{entity_kind}{analysis_type}", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    return format_results({
        f"{entity_kind}_id": entity_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": rp,
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
        "parameters": data.get("parameters", {}) if isinstance(data, dict) else {},
    })


def query_user_scoped_dashboard(analysis_type: str, start_datetime: str, end_datetime: str,
                                  period_type: str = "hourly",
                                  return_raw: bool = False) -> str:
    """Call /reports/{analysis_type}dashboard with useruuid instead of entity_id.

    Used by equipment/tenant/store/shopfloor/combined_equipment dashboards. These
    endpoints show the user's associated entities (not a specific entity), so they
    require a `useruuid` query param (read from MYEMS_USER_UUID) and do NOT take
    an entity_id.
    """
    _validate_period(period_type)
    from api_client import get_user_uuid
    params: Dict[str, Any] = {
        "useruuid": get_user_uuid(),
        "periodtype": period_type,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    data = call("GET", f"/reports/{analysis_type}dashboard", params=params)
    if return_raw:
        return format_results(data)
    return format_results({
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": data.get("reporting_period", {}) if isinstance(data, dict) else {},
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
        "parameters": data.get("parameters", {}) if isinstance(data, dict) else {},
    })


def query_meter_dashboard(space_id: int, energy_category: str,
                            start_datetime: str, end_datetime: str,
                            period_type: str = "hourly",
                            return_raw: bool = False) -> str:
    """Call /reports/meterdashboard — takes spaceid + energyCategory (not meterid).

    Despite the name, meterdashboard shows ALL meters in a space, similar to
    meter_tracking. energy_category is 'all' or a specific category ID.
    """
    _validate_period(period_type)
    params: Dict[str, Any] = {
        "spaceid": space_id,
        "energyCategory": energy_category,
        "periodtype": period_type,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    data = call("GET", "/reports/meterdashboard", params=params)
    if return_raw:
        return format_results(data)
    return format_results({
        "space_id": space_id,
        "energy_category": energy_category,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": data.get("reporting_period", {}) if isinstance(data, dict) else {},
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
        "parameters": data.get("parameters", {}) if isinstance(data, dict) else {},
    })


# ============================================================================
# Special: production, environment monitor, tenant bill
# ============================================================================

def query_space_production(space_id: int, product_id: int,
                           start_datetime: str, end_datetime: str,
                           period_type: str = "monthly",
                           base_start: Optional[str] = None,
                           base_end: Optional[str] = None,
                           return_raw: bool = False) -> str:
    """Call /reports/spaceproduction."""
    _validate_period(period_type)
    params: Dict[str, Any] = {
        "spaceid": space_id,
        "productid": product_id,
        "periodtype": period_type,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    if base_start:
        params["baseperiodstartdatetime"] = base_start
    if base_end:
        params["baseperiodenddatetime"] = base_end
    data = call("GET", "/reports/spaceproduction", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    return format_results({
        "space_id": space_id,
        "product_id": product_id,
        "period_type": period_type,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": rp,
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
    })


def query_enter_production(space_id: int, product_id: int,
                           start_datetime: str, end_datetime: str,
                           return_raw: bool = False) -> str:
    """Call /reports/enterproduction — no period_type, no base period."""
    params = {
        "spaceid": space_id,
        "productid": product_id,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    data = call("GET", "/reports/enterproduction", params=params)
    if return_raw:
        return format_results(data)
    rp = data.get("reporting_period", {}) if isinstance(data, dict) else {}
    return format_results({
        "space_id": space_id,
        "product_id": product_id,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": rp,
    })


def query_environment_monitor(sensor_id: int, time_range: str = "1h",
                               return_raw: bool = False) -> str:
    """Call /reports/spaceenvironmentmonitor — takes sensorid (not spaceid) + timerange."""
    if time_range not in ("1h", "24h"):
        raise MyEMSValidationError(f"Invalid time_range: {time_range}. Must be '1h' or '24h'")
    params = {"sensorid": sensor_id, "timerange": time_range, "quickmode": "true"}
    data = call("GET", "/reports/spaceenvironmentmonitor", params=params)
    if return_raw:
        return format_results(data)
    return format_results({
        "sensor_id": sensor_id,
        "time_range": time_range,
        "reporting_period": data.get("reporting_period", {}) if isinstance(data, dict) else {},
        "parameters": data.get("parameters", {}) if isinstance(data, dict) else {},
    })


def query_tenant_bill(tenant_id: int, start_datetime: str, end_datetime: str,
                       return_raw: bool = False) -> str:
    """Call /reports/tenantbill — period_type is hardcoded to 'daily' by the API."""
    params = {
        "tenantid": tenant_id,
        "reportingperiodstartdatetime": start_datetime,
        "reportingperiodenddatetime": end_datetime,
        "quickmode": "true",
    }
    data = call("GET", "/reports/tenantbill", params=params)
    if return_raw:
        return format_results(data)
    return format_results({
        "tenant_id": tenant_id,
        "start_datetime": start_datetime,
        "end_datetime": end_datetime,
        "reporting_period": data.get("reporting_period", {}) if isinstance(data, dict) else {},
        "base_period": data.get("base_period", {}) if isinstance(data, dict) else {},
        "tariffs": data.get("tariffs", []) if isinstance(data, dict) else [],
    })
