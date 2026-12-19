import http from './http';

/**
 * Energy category APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/category/category.service.js).
 * No new API is introduced; payloads keep the {"data": {...}} envelope.
 */

/** GET /energycategories -> [{id, name, unit_of_measure, kgce, kgco2e, ...}] */
export function listCategories() {
  return http.get('energycategories');
}

/** POST /energycategories, 201 on success */
export function createCategory(category) {
  return http.post('energycategories', { data: category });
}

/** PUT /energycategories/{id}, 200 on success (legacy sends the full row) */
export function updateCategory(category) {
  return http.put('energycategories/' + category.id, { data: category });
}

/** DELETE /energycategories/{id}, 204 on success */
export function deleteCategory(category) {
  return http.delete('energycategories/' + category.id);
}
