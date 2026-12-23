import { i18n } from '@/locales';
import { useToaster } from '@/composables/useToaster';

export { createLatestGate, reloadKeepingSearch } from '@/utils/searchReload';

/**
 * Surface a list/search load failure. Callers should keep the previous rows
 * instead of replacing them with [] so an API error does not look like
 * "no data".
 */
export function notifyLoadError(err) {
  const description = (err && err.description) || 'API.ERROR';
  useToaster().pop({
    type: 'error',
    title: i18n.global.t('API.ERROR'),
    body: i18n.global.t(description),
    showCloseButton: true
  });
}

