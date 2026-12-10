import type { LangCode } from '../utils/i18n';
import type { FortuneFormValues } from '../components/FortuneForm';
import type { SkyHistoryItem } from '../types/fortune';

const PREFS_KEY = '4sky_prefs_v1';
const HISTORY_KEY = '4sky_history_v1';
const MAX_HISTORY = 12;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 저장소 접근이 막힌 환경에서도 서비스 동작을 멈추지 않음
  }
}

export function loadSavedPrefs(fallback: FortuneFormValues): FortuneFormValues {
  const saved = safeRead<Partial<FortuneFormValues> | null>(PREFS_KEY, null);
  if (!saved || typeof saved.birthDate !== 'string') {
    return fallback;
  }

  const calendar: 'solar' | 'lunar' = saved.calendar === 'solar' ? 'solar' : 'lunar';
  return {
    ...fallback,
    ...saved,
    calendar,
    isLeapMonth: calendar === 'solar' ? false : Boolean(saved.isLeapMonth),
    includeModern:
      typeof saved.includeModern === 'boolean'
        ? saved.includeModern
        : fallback.includeModern,
  };
}

export function savePrefs(values: FortuneFormValues): void {
  safeWrite(PREFS_KEY, {
    ...values,
    isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
  });
}

export function loadHistory(): SkyHistoryItem[] {
  const list = safeRead<SkyHistoryItem[]>(HISTORY_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function upsertHistoryItem(item: SkyHistoryItem): SkyHistoryItem[] {
  const prev = loadHistory();
  const deduped = prev.filter((entry) => entry.id !== item.id);
  const next = [item, ...deduped].slice(0, MAX_HISTORY);
  safeWrite(HISTORY_KEY, next);
  return next;
}

export function clearHistory(): SkyHistoryItem[] {
  safeWrite(HISTORY_KEY, []);
  return [];
}

export function buildHistoryId(values: FortuneFormValues, lang: LangCode): string {
  return [
    values.birthDate,
    values.calendar,
    values.isLeapMonth ? 'leap' : 'std',
    values.targetYear,
    lang,
  ].join('|');
}