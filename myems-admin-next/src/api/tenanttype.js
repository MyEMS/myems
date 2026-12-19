import http from './http';

/**
 * Tenant Type APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/tenant/tenanttype.service.js).
 * No new API is introduced. CRUD keeps the {"data": {...}} envelope.
 */

/** GET /tenanttypes -> [{id, name, description, simplified_code}] */
export function listTenantTypes() {
  return http.get('tenanttypes');
}

/** POST /tenanttypes, 201 on success */
export function createTenantType(tenantType) {
  return http.post('tenanttypes', { data: tenantType });
}

/** PUT /tenanttypes/{id}, 200 on success */
export function updateTenantType(tenantType) {
  return http.put('tenanttypes/' + tenantType.id, { data: tenantType });
}

/** DELETE /tenanttypes/{id}, 204 on success */
export function deleteTenantType(tenantTypeId) {
  return http.delete('tenanttypes/' + tenantTypeId);
}
