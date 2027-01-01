import { articles, type Article } from '../../../data/articles';
import { guideMarkdown } from '../../../lib/knowledge';
import type { Locale } from '../../../lib/schema';
import { comparisons, type Comparison } from '../../../data/comparisons';
import { comparisonMarkdown } from '../../../lib/comparison-knowledge';
import { internationalMarkdown, internationalGuideSlug } from '../../../lib/international-guide';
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
    return new Response(internationalMarkdown(props.internationalLocale), {
      headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
    });
  const markdown = props.comparison
    ? comparisonMarkdown(props.comparison, props.locale)
    : guideMarkdown(props.article!, props.locale);
  return new Response(markdown, {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8' },
  });
}
