/**
 * Virtual Power Plant API wrappers (myems-api/core/virtualpowerplant.py).
 *
 * Field contract:
 *   - GET /virtualpowerplants returns rows {id, name, uuid, cost_center,
 *     balancing_price_point, svg, description, qrcode} (cost_center /
 *     balancing_price_point / svg are embedded objects or null; the qrcode
 *     value is 'virtualpowerplant:' + uuid and is not rendered, see the modal).
 *   - POST / PUT wrap the payload as {data: {...}} and the API reads the flat
 *     *_id keys (cost_center_id, balancing_price_point_id, svg_id).
 *   - DELETE returns 204; export returns the bare object; import posts the
 *     bare parsed object (no envelope); clone posts {"data": null}.
 *   - Microgrid binding lives under /virtualpowerplants/{id}/microgrids
 *     (GET -> [{id, name, uuid}], POST {data:{microgrid_id}} -> 201,
 *     DELETE /{mid} -> 204).
 */
import http from './http';

// ---- virtual power plant CRUD ----

export function listVirtualPowerPlants() {
  return http.get('virtualpowerplants');
}

export function createVirtualPowerPlant(data) {
  return http.post('virtualpowerplants', { data });
}

export function updateVirtualPowerPlant(virtualpowerplant) {
  return http.put('virtualpowerplants/' + virtualpowerplant.id, { data: virtualpowerplant });
}

export function deleteVirtualPowerPlant(virtualpowerplantId) {
  return http.delete('virtualpowerplants/' + virtualpowerplantId);
}

export function exportVirtualPowerPlant(virtualpowerplantId) {
  return http.get('virtualpowerplants/' + virtualpowerplantId + '/export');
}

export function importVirtualPowerPlant(payload) {
  return http.post('virtualpowerplants/import', payload);
}

export function cloneVirtualPowerPlant(virtualpowerplantId) {
  return http.post('virtualpowerplants/' + virtualpowerplantId + '/clone', { data: null });
}

// ---- virtual power plant microgrid binding ----

export function listVirtualPowerPlantMicrogrids(virtualpowerplantId) {
  return http.get('virtualpowerplants/' + virtualpowerplantId + '/microgrids');
}

export function bindVirtualPowerPlantMicrogrid(virtualpowerplantId, microgridId) {
  return http.post('virtualpowerplants/' + virtualpowerplantId + '/microgrids', {
    data: { microgrid_id: microgridId }
  });
}

export function unbindVirtualPowerPlantMicrogrid(virtualpowerplantId, microgridId) {
  return http.delete('virtualpowerplants/' + virtualpowerplantId + '/microgrids/' + microgridId);
}
