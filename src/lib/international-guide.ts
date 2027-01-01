import { internationalCopy } from '../data/international';
import {
  internationalGuideSlug,
  internationalTools,
  localPath,
  siteLanguages,
  type InternationalLocale,
  type InternationalTool,
} from './site-locales';

export { internationalGuideSlug } from './site-locales';

export function guideSource(tool: InternationalTool, locale: InternationalLocale) {
  const base = locale === 'zh-Hant' ? 'zh' : 'en';
  const guide = {
    bazi: 'bazi-basics',
    iching: 'iching-three-coins',
    tarot: 'tarot-beginner',
    ziwei: 'ziwei-twelve-palaces',
    daily: 'tarot-beginner',
  }[tool];
  return localPath(base, 'learn/' + guide);
}

export function internationalGuide(locale: InternationalLocale, site = 'https://wenbu.app') {
  const copy = internationalCopy[locale];
  const html = site + localPath(locale, 'learn');
  const root = site + '/knowledge/' + siteLanguages[locale].prefix + '/' + internationalGuideSlug;
  return {
    schemaVersion: 'wenbu-start-guide-1',
    id: 'wenbu-start',
    locale,
    html,
    markdown: root + '.md',
    json: root + '.json',
    title: copy.libraryTitle,
    description: copy.libraryLead,
    answer: copy.libraryLead,
    sections: internationalTools.map((tool) => ({
      id: tool,
      name: copy.tools[tool].name,
      description: copy.tools[tool].description,
      steps: copy.tools[tool].guide,
      toolUrl: site + localPath(locale, tool),
      sourceUrl: site + guideSource(tool, locale),
    })),
    questions: copy.questions,
    scope: 'full' as const,
    truncated: false,
  };
}

export function internationalMarkdown(locale: InternationalLocale) {
  const guide = internationalGuide(locale);
  const copy = internationalCopy[locale];
  const link = (label: string, url: string) => '[' + label.replace(/[\\[\]]/g, '\\$&') + '](' + url + ')';
  return [
    '# ' + guide.title,
    guide.answer,
    ...guide.sections.flatMap((section) => [
      '## ' + section.name,
      section.description,
      ...section.steps.map((step, i) => i + 1 + '. ' + step),
      link(section.name, section.toolUrl) + ' · ' + link(copy.sources, section.sourceUrl),
    ]),
    ...guide.questions.flatMap(({ question, answer }) => ['## ' + question, answer]),
    copy.disclosure,
    '[Wenbu](' + guide.html + ')',
    '',
  ].join('\n\n');
}
