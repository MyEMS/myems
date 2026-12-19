/**
 * Date formatting helpers matching legacy AngularJS filter patterns.
 */

function pad(value) {
  return String(value).padStart(2, '0');
}

/**
 * Equivalent to AngularJS | date:'yyyy-MM-dd HH:mm' (local timezone).
 * Falls back to the raw value when it cannot be parsed.
 */
export function formatDateTime(value) {
  if (!value) {
    return '';
  }
  // normalize MySQL-style "YYYY-MM-DD HH:MM:SS" for Safari-safe parsing;
  // myems-api returns UTC strings without a Z marker
  let normalized = value;
  if (typeof normalized === 'string' && /^[\d-]+ [\d:]+/.test(normalized)) {
    normalized = normalized.replace(' ', 'T') + 'Z';
  }
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }
  return (
    date.getFullYear() +
    '-' +
    pad(date.getMonth() + 1) +
    '-' +
    pad(date.getDate()) +
    ' ' +
    pad(date.getHours()) +
    ':' +
    pad(date.getMinutes())
  );
}
