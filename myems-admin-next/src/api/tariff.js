import http from './http';

/**
 * Tariff APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/tariff/tariff.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * clone posts {"data": null}; import posts the bare parsed JSON object.
 */

/** GET /tariffs -> [{id, name, energy_category:{id,name}, tariff_type, unit_of_price, valid_from, valid_through, timeofuse:[...]}] */
export function listTariffs() {
  return http.get('tariffs');
}

/** GET /tariffs?q=<keyword> */
export function searchTariffs(keyword) {
  return http.get('tariffs', { params: { q: keyword } });
}

/** POST /tariffs, 201 on success */
export function createTariff(tariff) {
  return http.post('tariffs', { data: tariff });
}

/** PUT /tariffs/{id}, 200 on success (legacy sends the full row) */
export function updateTariff(tariff) {
  return http.put('tariffs/' + tariff.id, { data: tariff });
}

/** DELETE /tariffs/{id}, 204 on success */
export function deleteTariff(tariff) {
  return http.delete('tariffs/' + tariff.id);
}

/** GET /tariffs/{id}/export -> the exportable JSON object */
export function exportTariff(tariff) {
  return http.get('tariffs/' + tariff.id + '/export');
}

/** POST /tariffs/import, bare JSON body (no {"data"} envelope), 201 on success */
export function importTariff(tariffObject) {
  return http.post('tariffs/import', tariffObject);
}

/** POST /tariffs/{id}/clone, body {"data": null}, 201 on success */
export function cloneTariff(tariff) {
  return http.post('tariffs/' + tariff.id + '/clone', { data: null });
}
