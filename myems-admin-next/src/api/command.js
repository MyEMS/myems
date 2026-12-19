import http from './http';

/**
 * Command APIs, 1:1 against the existing myems-api endpoints
 * (see myems-admin/app/services/settings/command/command.service.js).
 * No new API is introduced. Import posts the bare parsed object (no {"data"}
 * envelope) and clone posts {"data": null}, both like the legacy service.
 * Send is a PUT to /commands/{id}/send carrying the full row as {"data":
 * command}; the API only reads data.set_value, persists it and publishes the
 * resolved payload over MQTT, returning the string "success" on 200.
 */

/** GET /commands -> [{id, name, uuid, topic, payload, set_value, description}] */
export function listCommands() {
  return http.get('commands');
}

/** GET /commands?q=<keyword> */
export function searchCommands(keyword) {
  return http.get('commands', { params: { q: keyword } });
}

/** POST /commands, 201 on success */
export function createCommand(command) {
  return http.post('commands', { data: command });
}

/** PUT /commands/{id}, 200 on success */
export function updateCommand(command) {
  return http.put('commands/' + command.id, { data: command });
}

/** DELETE /commands/{id}, 204 on success (400 when bound to other entities) */
export function deleteCommand(command) {
  return http.delete('commands/' + command.id);
}

/** PUT /commands/{id}/send, 200 on success */
export function sendCommand(command) {
  return http.put('commands/' + command.id + '/send', { data: command });
}

/** GET /commands/{id}/export -> {name, topic, payload, set_value, description} */
export function exportCommand(command) {
  return http.get('commands/' + command.id + '/export');
}

/** POST /commands/import (bare JSON object, no envelope), 201 on success */
export function importCommand(imported) {
  return http.post('commands/import', imported);
}

/** POST /commands/{id}/clone, body {"data": null}, 201 on success */
export function cloneCommand(command) {
  return http.post('commands/' + command.id + '/clone', { data: null });
}
