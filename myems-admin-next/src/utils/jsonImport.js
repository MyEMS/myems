/**
 * JSON import must be a non-null object. Arrays and primitives are rejected
 * so format errors surface in the dialog instead of at the API.
 */
export function isImportPayload(parsed) {
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
}
