import http from './http';

/**
 * Energy item APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/category/energyitem.service.js).
 * No new API is introduced; payloads keep the {"data": {...}} envelope.
 * An energy item row embeds its category object as energy_category;
 * writes carry energy_category_id (derived by the edit dialog, as legacy).
 */

/** GET /energyitems -> [{id, name, energy_category: {...}, ...}] */
export function listEnergyItems() {
  return http.get('energyitems');
}

/** POST /energyitems, 201 on success */
export function createEnergyItem(energyItem) {
  return http.post('energyitems', { data: energyItem });
}

/** PUT /energyitems/{id}, 200 on success (legacy sends the full row) */
export function updateEnergyItem(energyItem) {
  return http.put('energyitems/' + energyItem.id, { data: energyItem });
}

/** DELETE /energyitems/{id}, 204 on success */
export function deleteEnergyItem(energyItem) {
  return http.delete('energyitems/' + energyItem.id);
}
