import http from './http';

/**
 * Data repair file APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/datasource/datarepairfile.service.js).
 * Uploads use multipart/form-data with the "file" field, the same field name
 * the legacy dropzone posted to /datarepairfiles.
 */

/** GET /datarepairfiles -> [{id, file_name, uuid, upload_datetime, status}] */
export function listDataRepairFiles() {
  return http.get('datarepairfiles');
}

/** POST /datarepairfiles (multipart/form-data, field "file"), 201 on success */
export function uploadDataRepairFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return http.post('datarepairfiles', formData);
}

/** GET /datarepairfiles/{id}/restore, 200 on success */
export function restoreDataRepairFile(dataRepairFile) {
  return http.get('datarepairfiles/' + dataRepairFile.id + '/restore');
}

/** DELETE /datarepairfiles/{id}, 204 on success */
export function deleteDataRepairFile(dataRepairFile) {
  return http.delete('datarepairfiles/' + dataRepairFile.id);
}
