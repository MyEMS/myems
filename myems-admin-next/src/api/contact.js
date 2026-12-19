import http from './http';

/**
 * Contact APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/contact/contact.service.js).
 * No new API is introduced. The module only has plain CRUD + search:
 * the legacy contact page has no export/import/clone.
 */

/** GET /contacts -> [{id, name, uuid, email, phone, description}] */
export function listContacts() {
  return http.get('contacts');
}

/** GET /contacts?q=<keyword> */
export function searchContacts(keyword) {
  return http.get('contacts', { params: { q: keyword } });
}

/** POST /contacts, 201 on success */
export function createContact(contact) {
  return http.post('contacts', { data: contact });
}

/** PUT /contacts/{id}, 200 on success (legacy sends the full row) */
export function updateContact(contact) {
  return http.put('contacts/' + contact.id, { data: contact });
}

/** DELETE /contacts/{id}, 204 on success */
export function deleteContact(contact) {
  return http.delete('contacts/' + contact.id);
}
