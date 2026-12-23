import { i18n } from '@/locales';

/**
 * Look up a flat key that itself contains dots (timezone names such as
 * "U.S. Mountain Standard Time"). vue-i18n treats "." as a nested path, so
 * t('TIMEZONE.' + name) cannot resolve those entries.
 */
export function translateFlatKey(namespace, key) {
  const locale = i18n.global.locale.value;
  const current = lookup(i18n.global.getLocaleMessage(locale), namespace, key);
  if (current != null) {
    return current;
  }
  const fallback = lookup(i18n.global.getLocaleMessage(i18n.global.fallbackLocale.value || 'en'), namespace, key);
  return fallback != null ? fallback : key;
}

function lookup(messages, namespace, key) {
  if (!messages || !messages[namespace] || typeof messages[namespace] !== 'object') {
    return null;
  }
  if (!Object.prototype.hasOwnProperty.call(messages[namespace], key)) {
    return null;
  }
  const value = messages[namespace][key];
  return typeof value === 'string' ? value : null;
}
