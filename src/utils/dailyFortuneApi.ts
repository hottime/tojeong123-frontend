import type { LangCode } from './i18n';
import { API_BASE_URL, normalizeLangCode } from './tojeongApi';

export interface DailyFortuneParams {
  birthDate: string;
  calendar: 'solar' | 'lunar';
  isLeapMonth: boolean;
  date?: string;
  lang: LangCode;
  signal?: AbortSignal;
}

export interface DailyFortuneContent {
  title?: string;
  summary?: string;
  advice?: string;
  caution?: string;
  relationship?: string;
  wealth?: string;
  relationsMoney?: string;
  [key: string]: any;
}

export interface DailyFortuneResult {
  date?: string;
  lang?: string;
  ganji?: {
    birthDayGanji?: string;
    todayGanji?: string;
  };
  factors?: {
    sipsin?: { code?: string; label?: string };
    unseong?: { code?: string; label?: string };
    combinationKey?: string;
  };
  score?: number;
  luckyColorKey?: string;
  luckyNumber?: number;
  content?: DailyFortuneContent;
  [key: string]: any;
}

export interface SplitDailyRelationshipWealth {
  relationship: string;
  wealth: string;
}

const RELATIONSHIP_PREFIX_RE =
  /^(?:대인\s*(?:관계|운)?\s*[:：]|관계\s*[:：]|relationships?\s*[:：]|interpersonal\s*[:：]|人际(?:关系)?\s*[:：]|対人(?:関係)?\s*[:：]|relaciones?\s*[:：])\s*/i;

const WEALTH_PREFIX_RE =
  /^(?:재물\s*(?:흐름|운)?\s*[:：]|금전\s*[:：]|wealth(?:\s*flow)?\s*[:：]|money\s*[:：]|财运(?:流向)?\s*[:：]|金運(?:\s*の流れ)?\s*[:：]|flujo\s+financiero\s*[:：]|dinero\s*[:：])\s*/i;

const WEALTH_SPLIT_RE =
  /(?:^|[\s\n.!?]+)((?:재물\s*(?:흐름|운)?|금전|wealth(?:\s*flow)?|money|财运(?:流向)?|金運(?:\s*の流れ)?|flujo\s+financiero|dinero)\s*[:：])/i;

export function extractDailyRelationshipAndWealth(
  content: DailyFortuneContent | null | undefined
): SplitDailyRelationshipWealth {
  if (!content || typeof content !== 'object') {
    return { relationship: '', wealth: '' };
  }

  const explicitRel =
    typeof content.relationship === 'string' ? content.relationship.trim() : '';
  const explicitWealth =
    typeof content.wealth === 'string' ? content.wealth.trim() : '';

  if (explicitRel || explicitWealth) {
    return {
      relationship: explicitRel,
      wealth: explicitWealth,
    };
  }

  const combined =
    typeof content.relationsMoney === 'string' ? content.relationsMoney.trim() : '';
  if (!combined) {
    return { relationship: '', wealth: '' };
  }

  const match = WEALTH_SPLIT_RE.exec(combined);
  if (match && typeof match.index === 'number') {
    const labelStart = match.index + match[0].indexOf(match[1]);
    return {
      relationship: combined
        .slice(0, labelStart)
        .replace(RELATIONSHIP_PREFIX_RE, '')
        .trim(),
      wealth: combined
        .slice(labelStart)
        .replace(WEALTH_PREFIX_RE, '')
        .trim(),
    };
  }

  return {
    relationship: combined.replace(RELATIONSHIP_PREFIX_RE, '').trim(),
    wealth: '',
  };
}

export function getTodayKstYmd(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());

  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export async function requestDailyFortune(
  params: DailyFortuneParams
): Promise<DailyFortuneResult> {
  const normalizedLang = normalizeLangCode(params.lang);
  const leapFlag = params.calendar === 'solar' ? false : Boolean(params.isLeapMonth);

  const query = new URLSearchParams({
    birthDate: params.birthDate,
    calendar: params.calendar,
    isLeap: String(leapFlag),
    lang: normalizedLang,
  });

  if (params.date) {
    query.set('date', params.date);
  }

  const endpoint = `${API_BASE_URL}/api/daily-fortune?${query.toString()}`;
  const res = await fetch(endpoint, {
    method: 'GET',
    signal: params.signal,
    headers: { Accept: 'application/json' },
  });

  const rawText = await res.text();
  let json: any = null;

  if (rawText) {
    try {
      json = JSON.parse(rawText);
    } catch {
      throw new Error(
        `오늘의 운세 JSON 파싱 실패 (HTTP ${res.status}): ${rawText.slice(0, 120)}`
      );
    }
  }

  if (!res.ok || json?.ok === false) {
    throw new Error(
      json?.error?.message ||
        json?.error ||
        `오늘의 운세 조회 실패 (HTTP ${res.status})`
    );
  }

  const payload = json?.data ?? json ?? {};

  return {
    ...payload,
    date: payload?.date ?? params.date,
    lang: normalizeLangCode(payload?.lang ?? normalizedLang),
  };
}