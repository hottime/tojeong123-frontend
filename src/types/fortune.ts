import type { LangCode } from '../utils/i18n';
import type { FortuneFormValues } from '../components/FortuneForm';

export interface SkyHistoryItem {
  id: string;
  params: FortuneFormValues;
  lang: LangCode;
  summaryTitle: string;
  headline: string;
  viewedAt: string;
}

export interface ActiveLookupQuery {
  values: FortuneFormValues;
  lang: LangCode;
}