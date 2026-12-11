import { API_BASE_URL } from './tojeongApi';
import type { LangCode } from './i18n';

export interface DailyFortuneParams {
  birthDate: string;
  calendar: 'solar' | 'lunar';
  isLeapMonth: boolean;
  date?: string;
  lang: LangCode;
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
  content?: any;
  [key: string]: any;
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
  const query = new URLSearchParams({
    birthDate: params.birthDate,
    calendar: params.calendar,
    isLeap: String(Boolean(params.isLeapMonth)),
    lang: params.lang,
  });

  if (params.date) {
    query.set('date', params.date);
  }

  const endpoint = `${API_BASE_URL}/api/daily-fortune?${query.toString()}`;
  const res = await fetch(endpoint, {
    method: 'GET',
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

  return json?.data ?? json;
}