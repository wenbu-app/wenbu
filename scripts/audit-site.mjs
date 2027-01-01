import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
const site = (process.env.SITE_URL || 'https://wenbu.app').replace(/\/$/, '');
async function walk(d) {
  const out = [];
  for (const f of await readdir(d, { withFileTypes: true })) {
    const p = join(d, f.name);
    if (f.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const files = await walk('dist'),
  htmlFiles = files.filter((x) => x.endsWith('.html')),
  errors = [],
  languageGroups = new Map(),
  indexable = new Set();
const exists = async (p) => {
  try {
    return (await stat(p)).isFile();
  } catch {
    return false;
  }
};
let links = 0;
for (const f of htmlFiles) {
  const html = await readFile(f, 'utf8');
  const visibleCopy = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<[^>]+>/g, ' ');
  if (/\bDeepSeek\b|deepseek-v\d/i.test(visibleCopy))
    errors.push(f + ': supplier branding must not appear in product copy');
  const url = f === 'dist/404.html' ? '/404/' : '/' + f.slice(5).replace(/index.html$/, '');
  // SSR can paint before React loads. An enabled control would accept and lose the first interaction.
  if (/^\/(en\/)?agent\/$/.test(url)) {
    const exampleEntry = html.match(/<button\b[^>]*class="agent-example-link"[^>]*>/)?.[0] || '';
    if (!/\bdisabled(?:="")?(?:\s|>)/.test(exampleEntry) || !exampleEntry.includes('aria-busy="true"'))
      errors.push(f + ': example entry must wait for client interaction readiness');
  }
  if (/^\/((?:en|zh-hant|ja|es)\/)?(bazi|iching|tarot|ziwei)\/$/.test(url)) {
    const inputGroup = html.match(/<fieldset\b[^>]*class="tool-inputs"[^>]*>/)?.[0] || '';
    if (!/\bdisabled(?:="")?(?:\s|>)/.test(inputGroup))
      errors.push(f + ': tool input must not accept values before hydration');
  }
  if (/^\/(en\/)?daily\/$/.test(url)) {
    for (const name of ['daily-card-back', 'daily-reveal-button']) {
      const button = html.match(new RegExp('<button\\b[^>]*class="[^"]*' + name + '[^"]*"[^>]*>'))?.[0] || '';
      if (!/\bdisabled(?:="")?(?:\s|>)/.test(button))
        errors.push(f + ': daily reveal must wait for hydration');
    }
  }
  if (
    /^\/((?:en|zh-hant|ja|es)\/)?(daily|agent|bazi|iching|tarot|ziwei|journal)\/$/.test(url) &&
    !/<main\b[^>]*data-clarity-mask="true"/.test(html)
  )
    errors.push(f + ': missing Clarity private-content mask');
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]+)"/)?.[1];
  if (canonical !== site + url) errors.push(f + ': wrong canonical ' + canonical);
  if (!/<meta name="description" content="[^"]{25,}"/.test(html))
    errors.push(f + ': missing/short description');
  if ((html.match(/<h1[\s>]/g) || []).length !== 1) errors.push(f + ': must have one h1');
  const language = html.match(/<html lang="([^"]+)"/)?.[1];
  const expectedLanguage = url.startsWith('/zh-hant/')
    ? 'zh-Hant'
    : url.startsWith('/ja/')
      ? 'ja'
      : url.startsWith('/es/')
        ? 'es'
        : url.startsWith('/en/')
          ? 'en'
          : 'zh-Hans';
  if (language !== expectedLanguage) errors.push(f + ': incorrect language ' + language);
  if (canonical && !/<meta name="robots" content="[^"]*noindex/.test(html)) indexable.add(canonical);
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch {
      errors.push(f + ': invalid JSON-LD');
    }
  }
  for (const m of html.matchAll(/(?:href|src)="(\/[^"#?]*)[^"]*"/g)) {
    const path = decodeURIComponent(m[1]);
    if (path.startsWith('//')) continue;
    links++;
    const dest = 'dist' + path + (path.endsWith('/') ? 'index.html' : '');
    if (!(await exists(dest))) errors.push(f + ': broken asset/link ' + path);
  }
  if (!f.endsWith('/404.html')) {
    const tags = [...html.matchAll(/<link\b[^>]*hreflang="([^"]+)" href="([^"]+)"/g)];
    const group = new Map(tags.map((tag) => [tag[1], tag[2]]));
    if (tags.length !== group.size) errors.push(f + ': duplicate language alternate');
    const bare = url.replace(/^\/(en|zh-hant|ja|es)(?=\/)/, '');
    const fullLocaleGroup = ['/', '/bazi/', '/iching/', '/tarot/', '/ziwei/', '/daily/'].includes(bare);
    const legacyGroup = { 'zh-Hans': bare, en: '/en' + bare, 'x-default': '/en' + bare };
    const starterLocales = { 'zh-Hant': '/zh-hant' + bare, ja: '/ja' + bare, es: '/es' + bare };
    const starterPage = bare === '/learn/' && expectedLanguage !== 'zh-Hans' && expectedLanguage !== 'en';
    const expected = starterPage
      ? starterLocales
      : fullLocaleGroup
        ? { ...legacyGroup, ...starterLocales }
        : legacyGroup;
    if (group.size !== Object.keys(expected).length) errors.push(f + ': unexpected language alternate count');
    for (const [lang, value] of Object.entries(expected))
      if (group.get(lang) !== site + value)
        errors.push(f + ': wrong alternate ' + lang + ' → ' + group.get(lang));
    if (group.get(language) !== canonical)
      errors.push(f + ': alternate set does not include its canonical URL');
    languageGroups.set(canonical, group);
  }
}
for (const [owner, alternatives] of languageGroups) {
  for (const [lang, destination] of alternatives) {
    if (lang === 'x-default') continue;
    const other = languageGroups.get(destination);
    if (
      !other ||
      other.size !== alternatives.size ||
      [...alternatives].some(([language, target]) => other.get(language) !== target)
    )
      errors.push(owner + ': non-reciprocal alternate ' + destination);
  }
}
const robots = await readFile('dist/robots.txt', 'utf8');
const headers = await readFile('dist/_headers', 'utf8');
const csp = headers.match(/Content-Security-Policy: ([^\n]+)/)?.[1] || '';
for (const directive of ['script-src', 'connect-src', 'img-src']) {
  const rule = csp.split(';').find((value) => value.trim().startsWith(directive + ' ')) || '';
  if (!rule.includes('https://*.clarity.ms')) errors.push('Clarity missing from CSP ' + directive);
  if (directive !== 'script-src' && !rule.includes('https://c.bing.com'))
    errors.push('Clarity image/connection endpoint missing from CSP ' + directive);
  if (directive === 'script-src' && rule.includes("'unsafe-inline'"))
    errors.push('Inline script protection must be retained');
}
if (!robots.includes('Sitemap: ' + site + '/sitemap.xml')) errors.push('Sitemap missing from robots');
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
const sitemapLocations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const sitemapUrls = new Set(sitemapLocations);
if (sitemapUrls.size !== sitemapLocations.length) errors.push('Duplicate URLs in sitemap');
for (const canonical of indexable)
  if (!sitemapUrls.has(canonical)) errors.push(canonical + ': missing indexable URL in sitemap');
for (const location of sitemapUrls)
  if (!indexable.has(location)) errors.push(location + ': sitemap points to a non-indexable URL');

if (sitemap.includes('/journal/') || sitemap.includes('/404/') || sitemap.includes('/move/'))
  errors.push('Private/noindex pages in sitemap');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else
  console.log(
    JSON.stringify(
      {
        pages: htmlFiles.length,
        internalReferencesChecked: links,
        indexablePages: (sitemap.match(/<loc>/g) || []).length,
        result: 'passed',
      },
      null,
      2,
    ),
  );
