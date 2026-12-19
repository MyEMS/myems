import http from './http';

/**
 * Emission factor APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/emissionfactor/emissionfactor.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * clone posts {"data": null}; import posts the bare parsed JSON object.
 */

/** GET /emissionfactors -> [{id, name, energy_category:{id,name}, unit_of_factor, valid_from, valid_through, timeofuse:[...]}] */
export function listEmissionFactors() {
  return http.get('emissionfactors');
}

/** GET /emissionfactors?q=<keyword> */
export function searchEmissionFactors(keyword) {
  return http.get('emissionfactors', { params: { q: keyword } });
}

/** POST /emissionfactors, 201 on success */
export function createEmissionFactor(emissionFactor) {
  return http.post('emissionfactors', { data: emissionFactor });
}

/** PUT /emissionfactors/{id}, 200 on success (legacy sends the full row) */
export function updateEmissionFactor(emissionFactor) {
  return http.put('emissionfactors/' + emissionFactor.id, { data: emissionFactor });
}

/** DELETE /emissionfactors/{id}, 204 on success */
export function deleteEmissionFactor(emissionFactor) {
  return http.delete('emissionfactors/' + emissionFactor.id);
}

/** GET /emissionfactors/{id}/export -> the exportable JSON object */
export function exportEmissionFactor(emissionFactor) {
  return http.get('emissionfactors/' + emissionFactor.id + '/export');
}

/** POST /emissionfactors/import, bare JSON body (no {"data"} envelope), 201 on success */
export function importEmissionFactor(emissionFactorObject) {
  return http.post('emissionfactors/import', emissionFactorObject);
}

/** POST /emissionfactors/{id}/clone, body {"data": null}, 201 on success */
export function cloneEmissionFactor(emissionFactor) {
  return http.post('emissionfactors/' + emissionFactor.id + '/clone', { data: null });
}
