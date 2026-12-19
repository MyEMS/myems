import http from './http';

/**
 * Knowledge file APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/knowledgefile/knowledgefile.service.js).
 * Uploads use multipart/form-data with the "file" field, the same field name
 * the legacy dropzone posted to /knowledgefiles (the API reads
 * req.get_param('file')).
 */

/** GET /knowledgefiles -> [{id, file_name, uuid, upload_datetime, user_display_name}] */
export function listKnowledgeFiles() {
  return http.get('knowledgefiles');
}

/** POST /knowledgefiles (multipart/form-data, field "file"), 201 on success */
export function uploadKnowledgeFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  return http.post('knowledgefiles', formData);
}

/** GET /knowledgefiles/{id}/restore, 200 on success */
export function restoreKnowledgeFile(knowledgeFile) {
  return http.get('knowledgefiles/' + knowledgeFile.id + '/restore');
}

/** DELETE /knowledgefiles/{id}, 204 on success */
export function deleteKnowledgeFile(knowledgeFile) {
  return http.delete('knowledgefiles/' + knowledgeFile.id);
}
