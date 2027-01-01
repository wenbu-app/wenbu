import type { InternationalLocale } from '../../lib/site-locales';
import { traditionalChinese } from './zh-hant';
import { japanese } from './ja';
import { spanish } from './es';
import type { InternationalCopy } from './types';

export const internationalCopy: Record<InternationalLocale, InternationalCopy> = {
  'zh-Hant': traditionalChinese,
  ja: japanese,
  es: spanish,
};
