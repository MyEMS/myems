import http from './http';

/**
 * Cost center APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/costcenter/*.service.js).
 * No new API is introduced. CRUD and binding sub-resources keep the
 * {"data": {...}} envelope; cost files are uploaded as multipart/form-data
 * with the "file" field (the legacy dropzone used the same field name).
 */

/** GET /costcenters -> [{id, name, external_id, ...}] */
export function listCostCenters() {
  return http.get('costcenters');
}

/** POST /costcenters, 201 on success */
export function createCostCenter(costCenter) {
  return http.post('costcenters', { data: costCenter });
}

/** PUT /costcenters/{id}, 200 on success (legacy sends the full row) */
export function updateCostCenter(costCenter) {
  return http.put('costcenters/' + costCenter.id, { data: costCenter });
}

/** DELETE /costcenters/{id}, 204 on success */
export function deleteCostCenter(costCenter) {
  return http.delete('costcenters/' + costCenter.id);
}

/** GET /costcenters/{id}/tariffs -> bound tariff rows */
export function listCostCenterTariffs(costCenterId) {
  return http.get('costcenters/' + costCenterId + '/tariffs');
}

/** POST /costcenters/{id}/tariffs, body {"data":{"tariff_id": n}}, 201 on success */
export function bindCostCenterTariff(costCenterId, tariffId) {
  return http.post('costcenters/' + costCenterId + '/tariffs', { data: { tariff_id: tariffId } });
}

/** DELETE /costcenters/{id}/tariffs/{tid}, 204 on success */
export function unbindCostCenterTariff(costCenterId, tariffId) {
  return http.delete('costcenters/' + costCenterId + '/tariffs/' + tariffId);
}

/** GET /costcenters/{id}/emissionfactors -> bound emission factor rows */
export function listCostCenterEmissionFactors(costCenterId) {
  return http.get('costcenters/' + costCenterId + '/emissionfactors');
}

/** POST /costcenters/{id}/emissionfactors, body {"data":{"emission_factor_id": n}}, 201 on success */
export function bindCostCenterEmissionFactor(costCenterId, emissionFactorId) {
  return http.post('costcenters/' + costCenterId + '/emissionfactors', {
    data: { emission_factor_id: emissionFactorId }
  });
}

/** DELETE /costcenters/{id}/emissionfactors/{eid}, 204 on success */
export function unbindCostCenterEmissionFactor(costCenterId, emissionFactorId) {
  return http.delete('costcenters/' + costCenterId + '/emissionfactors/' + emissionFactorId);
}

/** GET /costfiles -> [{id, file_name, uuid, upload_datetime, status}] */
export function listCostFiles() {
  return http.get('costfiles');
}

/** POST /costfiles (multipart/form-data, field "file"), 201 on success */
export function uploadCostFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return http.post('costfiles', formData);
}

/** GET /costfiles/{id}/restore, 200 on success */
export function restoreCostFile(costFile) {
  return http.get('costfiles/' + costFile.id + '/restore');
}

/** DELETE /costfiles/{id}, 204 on success */
export function deleteCostFile(costFile) {
  return http.delete('costfiles/' + costFile.id);
}
