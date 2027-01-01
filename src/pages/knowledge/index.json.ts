import { knowledgeIndex } from '../../lib/knowledge';
import { internationalGuide } from '../../lib/international-guide';
import { internationalLocales } from '../../lib/site-locales';

export function GET() {
  const localizedGuides = internationalLocales.map((locale) => {
    const { id, title, description, html, markdown, json } = internationalGuide(locale);
    return { id, locale, title, description, html, markdown, json, scope: 'full' };
  });
  return new Response(JSON.stringify({ ...knowledgeIndex(), localizedGuides }, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
