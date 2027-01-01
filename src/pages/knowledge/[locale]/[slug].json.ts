import { articles, type Article } from '../../../data/articles';
import { knowledgeDocument } from '../../../lib/knowledge';
import type { Locale } from '../../../lib/schema';
import { comparisons, type Comparison } from '../../../data/comparisons';
import { comparisonDocument } from '../../../lib/comparison-knowledge';
import { internationalGuide, internationalGuideSlug } from '../../../lib/international-guide';
import { internationalLocales, siteLanguages, type InternationalLocale } from '../../../lib/site-locales';

export function getStaticPaths() {
  return [
    ...internationalLocales.map((internationalLocale) => ({
      params: { locale: siteLanguages[internationalLocale].prefix, slug: internationalGuideSlug },
      props: { internationalLocale },
    })),
    ...articles
      .filter((a) => a.category === 'learn')
      .flatMap((article) =>
        (['zh', 'en'] as const).map((locale) => ({
          params: { locale, slug: article.slug },
          props: { article, locale },
        })),
      ),
    ...comparisons.flatMap((comparison) =>
      (['zh', 'en'] as const).map((locale) => ({
        params: { locale, slug: `compare-${comparison.slug}` },
        props: { comparison, locale },
      })),
    ),
  ];
}
type GuideProps =
  | { article?: Article; comparison?: Comparison; locale: Locale }
  | { internationalLocale: InternationalLocale };
export function GET({ props }: { props: GuideProps }) {
  if ('internationalLocale' in props)
    return new Response(JSON.stringify(internationalGuide(props.internationalLocale), null, 2), {
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
    });
  const document = props.comparison
    ? comparisonDocument(props.comparison, props.locale)
    : knowledgeDocument(props.article!, props.locale);
  return new Response(JSON.stringify(document, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
