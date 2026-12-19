import http from './http';

/**
 * Energy plan file APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/energyplanfile/energyplanfile.service.js).
 * Uploads use multipart/form-data with the "file" field, the same field name
 * the legacy dropzone posted to /energyplanfiles (the API reads
 * req.get_param('file')).
 */

/** GET /energyplanfiles -> [{id, file_name, uuid, upload_datetime, status}] */
export function listEnergyPlanFiles() {
  return http.get('energyplanfiles');
}

/** POST /energyplanfiles (multipart/form-data, field "file"), 201 on success */
export function uploadEnergyPlanFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return http.post('energyplanfiles', formData);
}

/** GET /energyplanfiles/{id}/restore, 200 on success */
export function restoreEnergyPlanFile(energyPlanFile) {
  return http.get('energyplanfiles/' + energyPlanFile.id + '/restore');
}

/** DELETE /energyplanfiles/{id}, 204 on success */
export function deleteEnergyPlanFile(energyPlanFile) {
  return http.delete('energyplanfiles/' + energyPlanFile.id);
}
