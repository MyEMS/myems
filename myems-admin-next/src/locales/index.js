import { createI18n } from 'vue-i18n';
import { getLanguage, setLanguage } from '@/utils/storage';
import bootstrapRtlUrl from '@/assets/css/bootstrap-rtl/bootstrap-rtl.min.css?url';

// vue-i18n setup (legacy: false), keys are 1:1 with the angular-translate bundles.
// Locale JSONs are produced by scripts/extract-locales.js (milestone M2).

const RTL_LANGUAGES = ['ar', 'fa'];

// Lazy loaders keep locale bundles out of the entry chunk (only the active
// language is downloaded, en is always preloaded as the fallback).
const localeLoaders = {
  de: () => import('./de.json'),
  en: () => import('./en.json'),
  zh_CN: () => import('./zh_CN.json'),
  fr: () => import('./fr.json'),
  es: () => import('./es.json'),
  ru: () => import('./ru.json'),
  ar: () => import('./ar.json'),
  vi: () => import('./vi.json'),
  th: () => import('./th.json'),
  tr: () => import('./tr.json'),
  ms: () => import('./ms.json'),
  id: () => import('./id.json'),
  zh_TW: () => import('./zh_TW.json'),
  pt: () => import('./pt.json'),
  ko_KR: () => import('./ko_KR.json'),
  it: () => import('./it.json'),
  pol: () => import('./pol.json'),
  nl: () => import('./nl.json'),
  jp: () => import('./jp.json'),
  fa: () => import('./fa.json')
};

export const i18n = createI18n({
  legacy: false,
  locale: getLanguage(),
  fallbackLocale: 'en',
  messages: {}
});

export async function loadLocaleMessages(lang) {
  const loader = localeLoaders[lang];
  if (!loader) {
    console.warn('[i18n] unknown locale: ' + lang);
    return false;
  }
  if (i18n.global.availableLocales.includes(lang)) {
    return true;
  }
  const mod = await loader();
  i18n.global.setLocaleMessage(lang, mod.default ?? mod);
  return true;
}

function applyRtl(lang) {
  const isRtl = RTL_LANGUAGES.includes(lang);
  document.documentElement.setAttribute('dir', isRtl ? 'rtl' : 'ltr');
  document.documentElement.setAttribute('lang', lang);
  const existing = document.getElementById('myems-rtl-style');
  if (isRtl && !existing) {
    const link = document.createElement('link');
    link.id = 'myems-rtl-style';
    link.rel = 'stylesheet';
    link.href = bootstrapRtlUrl;
    document.head.appendChild(link);
  } else if (!isRtl && existing) {
    existing.remove();
  }
}

/**
 * Switch the active language: load messages, update i18n + storage, apply RTL.
 * Same localStorage key and default as the legacy changeLanguage().
 */
export async function setLocale(lang) {
  const loaded = await loadLocaleMessages(lang);
  if (!loaded) {
    return false;
  }
  i18n.global.locale.value = lang;
  setLanguage(lang);
  applyRtl(lang);
  return true;
}

/**
 * Bootstrap helper: preload fallback + saved locale, then install the plugin.
 */
export async function setupI18n(app) {
  const saved = getLanguage();
  await Promise.all([loadLocaleMessages('en'), loadLocaleMessages(saved)]);
  applyRtl(saved);
  app.use(i18n);
}
