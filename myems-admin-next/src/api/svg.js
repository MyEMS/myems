import http from './http';

/**
 * SVG APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/svg/svg.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Field contract (myems-api/core/svg.py):
 *   - GET /svgs with the "QUICKMODE" header returns lightweight rows
 *     {id, name, uuid, description} WITHOUT source_code (used by the list tab
 *     and by the equipment / combined-equipment SVG dropdowns).
 *   - GET /svgs (no header) and GET /svgs/{id} return the full row INCLUDING
 *     source_code (used by the edit dialog and by the preview tab).
 *   - POST / PUT require data.source_code (the legacy modal bound the
 *     textarea to svg.svg, which never matched the API field; the Vue port
 *     binds source_code so create/update actually persist the drawing).
 */

// ---- read-only list (Quickmode) used by equipment / combined equipment ----

/** GET /svgs with the Quickmode header -> [{id, name, ...}] */
export function listSvgs() {
  return http.get('svgs', { headers: { Quickmode: 'true' } });
}

// ---- svg settings module ----

/** GET /svgs without Quickmode -> [{id, name, source_code, description}] */
export function listSvgsFull() {
  return http.get('svgs');
}

/** GET /svgs?q=<keyword> (full rows, as the legacy search sent no Quickmode) */
export function searchSvgs(keyword) {
  return http.get('svgs', { params: { q: keyword } });
}

/** GET /svgs/{id} -> full row {id, name, source_code, description} */
export function getSvg(svgId) {
  return http.get('svgs/' + svgId);
}

/** POST /svgs, 201 on success */
export function createSvg(svg) {
  return http.post('svgs', { data: svg });
}

/** PUT /svgs/{id}, 200 on success */
export function updateSvg(svg) {
  return http.put('svgs/' + svg.id, { data: svg });
}

/** DELETE /svgs/{id}, 204 on success */
export function deleteSvg(svgId) {
  return http.delete('svgs/' + svgId);
}

/** GET /svgs/{id}/export */
export function exportSvg(svgId) {
  return http.get('svgs/' + svgId + '/export');
}

/** POST /svgs/import (bare JSON object, no envelope), 201 on success */
export function importSvg(imported) {
  return http.post('svgs/import', imported);
}

/** POST /svgs/{id}/clone, body {"data": null}, 201 on success */
export function cloneSvg(svgId) {
  return http.post('svgs/' + svgId + '/clone', { data: null });
}
