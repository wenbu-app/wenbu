/** Public UI locales. Editorial editions and calculation payloads still have their own zh/en contract. */
export const siteLocaleIds = ['zh', 'en', 'zh-Hant', 'ja', 'es'] as const;
export type SiteLocale = (typeof siteLocaleIds)[number];
export type InternationalLocale = Exclude<SiteLocale, 'zh' | 'en'>;

export const siteLanguages = {
  zh: {
    prefix: '',
    tag: 'zh-Hans',
    name: '简体中文',
    openGraph: 'zh_CN',
    response: 'natural Simplified Chinese',
  },
  en: { prefix: 'en', tag: 'en', name: 'English', openGraph: 'en_US', response: 'clear English' },
  'zh-Hant': {
    prefix: 'zh-hant',
    tag: 'zh-Hant',
    name: '繁體中文',
    openGraph: 'zh_TW',
    response: 'natural Traditional Chinese, using traditional characters',
  },
  ja: { prefix: 'ja', tag: 'ja', name: '日本語', openGraph: 'ja_JP', response: 'natural Japanese' },
  es: {
    prefix: 'es',
    tag: 'es',
    name: 'Español',
    openGraph: 'es_ES',
    response: 'clear, region-neutral Spanish',
  },
} as const;

export const internationalLocales = ['zh-Hant', 'ja', 'es'] as const satisfies readonly InternationalLocale[];
const editorialLocales = ['zh', 'en'] as const;
export const internationalPaths = ['', 'learn', 'bazi', 'iching', 'tarot', 'ziwei', 'daily'] as const;
export type InternationalPath = (typeof internationalPaths)[number];
export const internationalGuideSlug = 'wenbu-start';
export const internationalTools = ['bazi', 'iching', 'tarot', 'ziwei', 'daily'] as const;
export type InternationalTool = (typeof internationalTools)[number];

export function siteLocale(value: unknown): SiteLocale | undefined {
  return siteLocaleIds.find((locale) => locale === value);
}

export function localeFromPath(path: string): SiteLocale {
  const segment = path.replace(/^\//, '').split('/')[0];
  return siteLocaleIds.find((locale) => siteLanguages[locale].prefix === segment) ?? 'zh';
}

export function localeFromDocument(language: string): SiteLocale {
  return siteLocaleIds.find((locale) => siteLanguages[locale].tag === language) ?? 'en';
}

export function localPath(locale: SiteLocale, path = ''): string {
  const route = path.replace(/^\/+|\/+$/g, '');
  return (
    '/' +
    [siteLanguages[locale].prefix, route]
      .filter(Boolean)
      .map((part) => part + '/')
      .join('')
  );
}

export function bareSitePath(path: string): string {
  const normalized = path.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
  const prefix = siteLanguages[localeFromPath('/' + normalized)].prefix;
  return prefix ? normalized.slice(prefix.length).replace(/^\//, '') : normalized;
}

export function isInternationalPath(path: string): path is InternationalPath {
  return (internationalPaths as readonly string[]).includes(path);
}

function equivalentLocales(path: string, current: SiteLocale): readonly SiteLocale[] {
  if (path === '404') return [];
  if (path === 'learn') return current === 'zh' || current === 'en' ? editorialLocales : internationalLocales;
  return isInternationalPath(path) ? siteLocaleIds : editorialLocales;
}

export function alternatePages(path: string, current: SiteLocale = 'zh') {
  const route = bareSitePath(path);
  const languages = equivalentLocales(route, current);
  return [
    ...languages.map((locale) => ({ language: siteLanguages[locale].tag, path: localPath(locale, route) })),
    ...(languages.includes('en') ? [{ language: 'x-default', path: localPath('en', route) }] : []),
  ];
}

/** The menu can take a reader to the localized starting point even when this document has two editions. */
export function languageDestination(locale: SiteLocale, path: string, current: SiteLocale) {
  const route = bareSitePath(path);
  const equivalent = equivalentLocales(route, current).includes(locale);
  const isLibrary = /^(?:learn|compare|blog)(?:\/|$)/.test(route) || route === 'editorial-template';
  return { path: localPath(locale, equivalent ? route : isLibrary ? 'learn' : ''), equivalent };
}
