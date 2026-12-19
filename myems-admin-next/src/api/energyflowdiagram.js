import http from './http';

/**
 * Energy Flow Diagram APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin controllers for views/settings/energyflowdiagram/*).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope;
 * import posts the bare parsed object and clone posts {"data": null}.
 *
 * Sub-resources (nodes / links) are scoped under one diagram:
 *   GET    /energyflowdiagrams/{id}/nodes
 *   POST   /energyflowdiagrams/{id}/nodes           body: {"data": {...}}
 *   PUT    /energyflowdiagrams/{id}/nodes/{nid}     body: {"data": {...}}
 *   DELETE /energyflowdiagrams/{id}/nodes/{nid}
 *   GET    /energyflowdiagrams/{id}/links
 *   POST   /energyflowdiagrams/{id}/links           body: {"data": {...}}
 *   PUT    /energyflowdiagrams/{id}/links/{lid}     body: {"data": {...}}
 *   DELETE /energyflowdiagrams/{id}/links/{lid}
 *
 * Note: GET /energyflowdiagrams already returns each diagram with its nested
 * "nodes" and "links" arrays (the preview tab reads them from there).
 */

// ---- energy flow diagrams CRUD ----

/** GET /energyflowdiagrams -> [{id, name, description, nodes, links}] */
export function listEnergyFlowDiagrams() {
  return http.get('energyflowdiagrams');
}

/** GET /energyflowdiagrams?q=<keyword> */
export function searchEnergyFlowDiagrams(keyword) {
  return http.get('energyflowdiagrams', { params: { q: keyword } });
}

/** POST /energyflowdiagrams, 201 on success */
export function createEnergyFlowDiagram(energyflowdiagram) {
  return http.post('energyflowdiagrams', { data: energyflowdiagram });
}

/** PUT /energyflowdiagrams/{id}, 200 on success */
export function updateEnergyFlowDiagram(energyflowdiagram) {
  return http.put('energyflowdiagrams/' + energyflowdiagram.id, { data: energyflowdiagram });
}

/** DELETE /energyflowdiagrams/{id}, 204 on success */
export function deleteEnergyFlowDiagram(energyflowdiagramId) {
  return http.delete('energyflowdiagrams/' + energyflowdiagramId);
}

/** GET /energyflowdiagrams/{id}/export */
export function exportEnergyFlowDiagram(energyflowdiagramId) {
  return http.get('energyflowdiagrams/' + energyflowdiagramId + '/export');
}

/** POST /energyflowdiagrams/import (bare JSON object, no envelope), 201 on success */
export function importEnergyFlowDiagram(imported) {
  return http.post('energyflowdiagrams/import', imported);
}

/** POST /energyflowdiagrams/{id}/clone, body {"data": null}, 201 on success */
export function cloneEnergyFlowDiagram(energyflowdiagramId) {
  return http.post('energyflowdiagrams/' + energyflowdiagramId + '/clone', { data: null });
}

// ---- nodes ----

/** GET /energyflowdiagrams/{id}/nodes -> [{id, name}] */
export function listEnergyFlowDiagramNodes(energyflowdiagramId) {
  return http.get('energyflowdiagrams/' + energyflowdiagramId + '/nodes');
}

/** POST /energyflowdiagrams/{id}/nodes, body {"data": node}, 201 on success */
export function createEnergyFlowDiagramNode(energyflowdiagramId, node) {
  return http.post('energyflowdiagrams/' + energyflowdiagramId + '/nodes', { data: node });
}

/** PUT /energyflowdiagrams/{id}/nodes/{nid}, body {"data": node}, 200 on success */
export function updateEnergyFlowDiagramNode(energyflowdiagramId, node) {
  return http.put(
    'energyflowdiagrams/' + energyflowdiagramId + '/nodes/' + node.id,
    { data: node }
  );
}

/** DELETE /energyflowdiagrams/{id}/nodes/{nid}, 204 on success */
export function deleteEnergyFlowDiagramNode(energyflowdiagramId, nodeId) {
  return http.delete('energyflowdiagrams/' + energyflowdiagramId + '/nodes/' + nodeId);
}

// ---- links ----

/** GET /energyflowdiagrams/{id}/links -> [{id, source_node, target_node, meter}] */
export function listEnergyFlowDiagramLinks(energyflowdiagramId) {
  return http.get('energyflowdiagrams/' + energyflowdiagramId + '/links');
}

/** POST /energyflowdiagrams/{id}/links, body {"data": link}, 201 on success */
export function createEnergyFlowDiagramLink(energyflowdiagramId, link) {
  return http.post('energyflowdiagrams/' + energyflowdiagramId + '/links', { data: link });
}

/** PUT /energyflowdiagrams/{id}/links/{lid}, body {"data": link}, 200 on success */
export function updateEnergyFlowDiagramLink(energyflowdiagramId, link) {
  return http.put(
    'energyflowdiagrams/' + energyflowdiagramId + '/links/' + link.id,
    { data: link }
  );
}

/** DELETE /energyflowdiagrams/{id}/links/{lid}, 204 on success */
export function deleteEnergyFlowDiagramLink(energyflowdiagramId, linkId) {
  return http.delete('energyflowdiagrams/' + energyflowdiagramId + '/links/' + linkId);
}
