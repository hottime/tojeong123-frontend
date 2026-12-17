import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import type { FortuneFormValues } from '../components/FortuneForm';
import type { FortuneSummaryData } from '../components/FortuneSummary';
import {
  buildHistoryId,
  clearHistory,
  loadHistory,
  loadSavedPrefs,
  savePrefs,
  upsertHistoryItem,
} from '../storage/skyStorage';
import type { ActiveLookupQuery, SkyHistoryItem } from '../types/fortune';
import {
  fetchBirthdayWeather,
  resolveBirthdayEvents,
  type BirthdayCardItem,
} from '../utils/birthdayService';
import {
  getTodayKstYmd,
  requestDailyFortune,
  type DailyFortuneResult,
} from '../utils/dailyFortuneApi';
import type { LangCode } from '../utils/i18n';
import {
  formatYmd,
  mapFortuneResponse,
  parseDateParts,
  requestTojeongFortune,
} from '../utils/tojeongApi';

export const DEFAULT_FORM_VALUES: FortuneFormValues = {
  birthDate: '2006-02-14',
  calendar: 'solar',
  targetYear: 2027,
  isLeapMonth: false,
  includeModern: true,
};

const VALID_LANGS: LangCode[] = ['ko', 'en', 'zh', 'ja', 'es'];

const WAKING_NOTICE_DELAY_MS = 2000;
const RETRY_DELAYS_MS = [1500, 3000];
const MAX_TRANSIENT_RETRIES = 2;
const TRANSIENT_HTTP_STATUSES = new Set([502, 503, 504]);
const TRANSIENT_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ETIMEDOUT',
  'EAI_AGAIN',
]);

export interface LookupOptions {
  lang?: LangCode;
  signal?: AbortSignal;
}

export interface UseTojeongAppReturn {
  lang: LangCode;
  setLang: (nextLang: LangCode) => void;
  formValues: FortuneFormValues;
  activeQuery: ActiveLookupQuery | null;
  mapped: ReturnType<typeof mapFortuneResponse> | null;
  summaryData: FortuneSummaryData | null;
  isLoading: boolean;
  isWaking: boolean;
  errorMsg: string;
  eventIndex: number;
  dailyFortune: DailyFortuneResult | null;
  dailyLoading: boolean;
  isDailyWaking: boolean;
  dailyError: string;
  history: SkyHistoryItem[];
  shareStatus: string;
  handleSubmitForm: (values: FortuneFormValues, options?: LookupOptions) => void;
  retryLastLookup: () => void;
  refreshDailyFortune: (options?: LookupOptions) => void;
  handleReplayHistory: (item: SkyHistoryItem) => void;
  handleClearHistory: () => void;
  handleShareResult: () => Promise<void>;
  prevEvent: () => void;
  nextEvent: () => void;
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (!err) return fallback;
  if (typeof err === 'string') return err.trim() || fallback;

  if (typeof err === 'object') {
    const record = err as {
      message?: unknown;
      error?: unknown;
      code?: unknown;
      data?: { error?: unknown; message?: unknown };
    };

    if (typeof record.message === 'string' && record.message.trim()) {
      return record.message.trim();
    }

    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error.trim();
    }

    if (record.error && typeof record.error === 'object') {
      const nested = record.error as { message?: unknown; code?: unknown };
      if (typeof nested.message === 'string' && nested.message.trim()) {
        return nested.message.trim();
      }
      if (typeof nested.code === 'string' && nested.code.trim()) {
        return nested.code.trim();
      }
    }

    if (record.data?.error && typeof record.data.error === 'object') {
      const nestedDataErr = record.data.error as { message?: unknown; code?: unknown };
      if (typeof nestedDataErr.message === 'string' && nestedDataErr.message.trim()) {
        return nestedDataErr.message.trim();
      }
      if (typeof nestedDataErr.code === 'string' && nestedDataErr.code.trim()) {
        return nestedDataErr.code.trim();
      }
    }

    if (typeof record.data?.message === 'string' && record.data.message.trim()) {
      return record.data.message.trim();
    }

    if (typeof record.code === 'string' && record.code.trim()) {
      return record.code.trim();
    }
  }

  return fallback;
}

function formatUserFacingError(err: unknown, fallback: string): string {
  const raw = extractErrorMessage(err, fallback);
  const lower = raw.toLowerCase();
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('upstream_unavailable') ||
    lower.includes('upstream_timeout')
  ) {
    return '서버가 깨어나는 중이거나 연결이 일시적으로 지연되고 있습니다. 잠시 후 다시 시도해 주세요.';
  }
  return raw;
}

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as {
    name?: string;
    message?: string;
    status?: number;
    code?: string;
    data?: { status?: number };
  };

  if (record.name === 'AbortError') return false;
  if (record.name === 'TypeError') return true;

  const msg = String(record.message || '').toLowerCase();
  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('http_502') ||
    msg.includes('http_503') ||
    msg.includes('http_504')
  ) {
    return true;
  }

  const status = Number(record.status ?? record.data?.status ?? 0);
  if (TRANSIENT_HTTP_STATUSES.has(status)) return true;

  const code = String(record.code || '').toUpperCase();
  return TRANSIENT_ERROR_CODES.has(code);
}

function throwIfTransientPayload(res: any): void {
  if (!res || typeof res !== 'object') return;
  const status = Number(res.status ?? res.data?.status ?? 0);
  const code = String(res.code ?? res.error?.code ?? '').toUpperCase();
  if (
    res.ok === false &&
    (TRANSIENT_HTTP_STATUSES.has(status) || TRANSIENT_ERROR_CODES.has(code))
  ) {
    const err = new Error(extractErrorMessage(res, `HTTP_${status || 502}`));
    (err as any).status = status || 502;
    (err as any).code = code || undefined;
    throw err;
  }
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }

    const timer = window.setTimeout(() => {
      cleanup();
      resolve();
    }, ms);

    const onAbort = () => {
      cleanup();
      reject(new DOMException('Aborted', 'AbortError'));
    };

    const cleanup = () => {
      window.clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    };

    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function runWithWakeupRetry<T>(
  task: (attempt: number) => Promise<T>,
  options: {
    signal?: AbortSignal;
    onWakingChange: (waking: boolean) => void;
    maxRetries?: number;
    retryDelaysMs?: number[];
  }
): Promise<T> {
  const {
    signal,
    onWakingChange,
    maxRetries = MAX_TRANSIENT_RETRIES,
    retryDelaysMs = RETRY_DELAYS_MS,
  } = options;

  onWakingChange(false);
  const wakingTimer = window.setTimeout(() => {
    if (!signal?.aborted) {
      onWakingChange(true);
    }
  }, WAKING_NOTICE_DELAY_MS);

  try {
    let lastErr: unknown;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
      }

      try {
        return await task(attempt);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError' || signal?.aborted) {
          throw err;
        }
        lastErr = err;
        const canRetry = attempt < maxRetries && isTransientError(err);
        if (!canRetry) {
          throw err;
        }
        onWakingChange(true);
        await sleepWithAbort(retryDelaysMs[attempt] ?? 2000, signal);
      }
    }

    throw lastErr;
  } finally {
    window.clearTimeout(wakingTimer);
    onWakingChange(false);
  }
}

function parseQueryParams(): {
  values: FortuneFormValues;
  lang?: LangCode;
  autoRun: boolean;
} | null {
  const sp = new URLSearchParams(window.location.search);
  const birth = sp.get('birth');
  const cal = sp.get('cal');
  const yearStr = sp.get('year');
  const leap = sp.get('leap') === '1';
  const rawLang = sp.get('lang') as LangCode | null;

  if (!birth && !cal && !yearStr && !rawLang) return null;

  const formattedBirth = birth ? formatYmd(birth) : '';
  const validBirth = formattedBirth || DEFAULT_FORM_VALUES.birthDate;
  const validCal: 'solar' | 'lunar' = cal === 'solar' ? 'solar' : 'lunar';
  const parsedYear = Number(yearStr);
  const validYear =
    Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
      ? parsedYear
      : DEFAULT_FORM_VALUES.targetYear;

  const validLang = rawLang && VALID_LANGS.includes(rawLang) ? rawLang : undefined;

  return {
    values: {
      birthDate: validBirth,
      calendar: validCal,
      targetYear: validYear,
      isLeapMonth: validCal === 'lunar' ? leap : false,
      includeModern: true,
    },
    lang: validLang,
    autoRun: Boolean(formattedBirth || yearStr),
  };
}

function resolveSolarDate(
  values: FortuneFormValues,
  rawApiData: any,
  mappedSummary: FortuneSummaryData
): string {
  if (values.calendar === 'solar') return values.birthDate;

  const fromApi = formatYmd(
    rawApiData?.solar_date ||
      rawApiData?.birth_solar ||
      rawApiData?.raw?.solar_date ||
      rawApiData?.raw?.birth_solar ||
      rawApiData?.raw?.input?.solar_date ||
      rawApiData?.raw?.input?.birth_solar
  );
  if (fromApi) return fromApi;

  const calSub = mappedSummary?.calendarInfo?.sub || '';
  const matchSolar = /Solar\s+(\d{4}-\d{2}-\d{2})/i.exec(calSub);
  if (matchSolar?.[1] && parseDateParts(matchSolar[1])) {
    return matchSolar[1];
  }

  return values.birthDate;
}

function extractBackendEvents(rawApiData: any): BirthdayCardItem[] | undefined {
  const candidates = [
    rawApiData?.historical_events,
    rawApiData?.historicalEvents,
    rawApiData?.raw?.historical_events,
  ];
  return candidates.find((list) => Array.isArray(list) && list.length > 0);
}

function mergeSignals(a?: AbortSignal, b?: AbortSignal): AbortSignal {
  const controller = new AbortController();
  const onAbort = () => controller.abort();

  if (a?.aborted || b?.aborted) {
    controller.abort();
    return controller.signal;
  }

  a?.addEventListener('abort', onAbort, { once: true });
  b?.addEventListener('abort', onAbort, { once: true });

  return controller.signal;
}

export function useTojeongApp(): UseTojeongAppReturn {
  const [lang, setLang] = useState<LangCode>(() => {
    const fromQuery = parseQueryParams();
    return fromQuery?.lang || 'ko';
  });
  const [formValues, setFormValues] = useState<FortuneFormValues>(() => {
    const fromQuery = parseQueryParams();
    return fromQuery ? fromQuery.values : loadSavedPrefs(DEFAULT_FORM_VALUES);
  });

  const [activeQuery, setActiveQuery] = useState<ActiveLookupQuery | null>(null);
  const [lastApiData, setLastApiData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isWaking, setIsWaking] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [eventIndex, setEventIndex] = useState<number>(0);

  const [dailyFortune, setDailyFortune] = useState<DailyFortuneResult | null>(null);
  const [dailyLoading, setDailyLoading] = useState<boolean>(false);
  const [isDailyWaking, setIsDailyWaking] = useState<boolean>(false);
  const [dailyError, setDailyError] = useState<string>('');

  const [history, setHistory] = useState<SkyHistoryItem[]>(() => loadHistory());
  const [shareStatus, setShareStatus] = useState<string>('');

  const [fetchedWeatherInfo, setFetchedWeatherInfo] = useState<BirthdayCardItem | null>(null);
  const [fetchedEvents, setFetchedEvents] = useState<BirthdayCardItem[] | null>(null);

  const mainAbortRef = useRef<AbortController | null>(null);
  const dailyAbortRef = useRef<AbortController | null>(null);
  const mainSeqRef = useRef<number>(0);
  const dailySeqRef = useRef<number>(0);
  const prevLangRef = useRef<LangCode | null>(null);
  const activeQueryRef = useRef<ActiveLookupQuery | null>(null);
  const didAutoRunRef = useRef<boolean>(false);

  useEffect(() => {
    activeQueryRef.current = activeQuery;
  }, [activeQuery]);

  const fetchDailyForValues = useCallback(
    async (
      values: FortuneFormValues,
      targetLang: LangCode,
      externalSignal?: AbortSignal
    ) => {
      dailyAbortRef.current?.abort();
      const controller = new AbortController();
      dailyAbortRef.current = controller;
      const signal = mergeSignals(controller.signal, externalSignal);

      const seq = ++dailySeqRef.current;
      setDailyLoading(true);
      setIsDailyWaking(false);
      setDailyError('');
      setDailyFortune(null);

      try {
        const today = getTodayKstYmd();
        const res = await runWithWakeupRetry(
          async () => {
            const rawRes = await (requestDailyFortune as any)({
              birthDate: values.birthDate,
              calendar: values.calendar,
              isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
              date: today,
              lang: targetLang,
              signal,
            });
            throwIfTransientPayload(rawRes);
            return rawRes;
          },
          {
            signal,
            onWakingChange: (waking) => {
              if (seq === dailySeqRef.current) {
                setIsDailyWaking(waking);
              }
            },
          }
        );

        if (signal.aborted || seq !== dailySeqRef.current) return;

        if (res && typeof res === 'object' && res.ok === false) {
          setDailyFortune(null);
          setDailyError(
            formatUserFacingError(res, '오늘의 운세 조회 중 오류가 발생했습니다.')
          );
          return;
        }

        const payload =
          res && typeof res === 'object' && 'data' in res && res.data ? res.data : res;
        setDailyFortune(payload);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal.aborted) return;
        if (seq === dailySeqRef.current) {
          setDailyFortune(null);
          setDailyError(
            formatUserFacingError(err, '오늘의 운세 조회 중 오류가 발생했습니다.')
          );
        }
      } finally {
        if (seq === dailySeqRef.current) {
          setDailyLoading(false);
          setIsDailyWaking(false);
        }
      }
    },
    []
  );

  const mapped = useMemo(() => {
    if (!lastApiData || !activeQuery) return null;
    return mapFortuneResponse(lastApiData, activeQuery.values, activeQuery.lang, true);
  }, [lastApiData, activeQuery]);

  const runLookup = useCallback(
    async (
      values: FortuneFormValues,
      targetLang: LangCode,
      externalSignal?: AbortSignal
    ) => {
      const normalizedValues: FortuneFormValues = {
        ...values,
        isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
      };

      mainAbortRef.current?.abort();
      const controller = new AbortController();
      mainAbortRef.current = controller;
      const signal = mergeSignals(controller.signal, externalSignal);

      const seq = ++mainSeqRef.current;
      setFormValues(normalizedValues);
      savePrefs(normalizedValues);
      setIsLoading(true);
      setIsWaking(false);
      setErrorMsg('');
      setShareStatus('');
      setEventIndex(0);
      setLastApiData(null);
      setActiveQuery(null);
      setDailyFortune(null);
      setDailyError('');
      setFetchedWeatherInfo(null);
      setFetchedEvents(null);

      try {
        const data = await runWithWakeupRetry(
          async () => {
            const rawData = await (requestTojeongFortune as any)(
              normalizedValues,
              targetLang,
              signal
            );
            throwIfTransientPayload(rawData);
            return rawData;
          },
          {
            signal,
            onWakingChange: (waking) => {
              if (seq === mainSeqRef.current) {
                setIsWaking(waking);
              }
            },
          }
        );

        if (signal.aborted || seq !== mainSeqRef.current) return;

        const nextMapped = mapFortuneResponse(data, normalizedValues, targetLang, true);
        const calLabel = normalizedValues.calendar === 'lunar' ? '음' : '양';
        const summaryTitle = `${normalizedValues.birthDate}(${calLabel}) · ${normalizedValues.targetYear}`;
        const gwaeLabel = (nextMapped.summary?.gwaeCode || '').trim();
        const modernLead = (nextMapped.detail?.modernSummary || '')
          .split(/[.!?]\s/)[0]
          .trim();
        const headline =
          [gwaeLabel, modernLead].filter(Boolean).join(' · ') ||
          `${normalizedValues.targetYear}년 풀이`;

        const updatedHistory = upsertHistoryItem({
          id: buildHistoryId(normalizedValues, targetLang),
          params: normalizedValues,
          lang: targetLang,
          summaryTitle,
          headline,
          viewedAt: new Date().toISOString(),
        });

        setLastApiData(data);
        setActiveQuery({ values: normalizedValues, lang: targetLang });
        setHistory(updatedHistory);

        const solarDate = resolveSolarDate(normalizedValues, data, nextMapped.summary);
        const backendEvents = extractBackendEvents(data);

        void Promise.allSettled([
          fetchBirthdayWeather(solarDate, targetLang),
          resolveBirthdayEvents(backendEvents, solarDate, targetLang),
        ]).then(([weatherRes, eventsRes]) => {
          if (signal.aborted || seq !== mainSeqRef.current) return;

          if (
            weatherRes.status === 'fulfilled' &&
            weatherRes.value?.main &&
            weatherRes.value.main !== '-'
          ) {
            setFetchedWeatherInfo(weatherRes.value);
          }

          if (
            eventsRes.status === 'fulfilled' &&
            Array.isArray(eventsRes.value) &&
            eventsRes.value.length > 0
          ) {
            setFetchedEvents(eventsRes.value);
          }
        });

        void fetchDailyForValues(normalizedValues, targetLang, signal);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal.aborted) return;
        if (seq === mainSeqRef.current) {
          setLastApiData(null);
          setActiveQuery(null);
          setDailyFortune(null);
          setErrorMsg(formatUserFacingError(err, '조회 중 오류가 발생했습니다.'));
        }
      } finally {
        if (seq === mainSeqRef.current) {
          setIsLoading(false);
          setIsWaking(false);
        }
      }
    },
    [fetchDailyForValues]
  );

  const retryLastLookup = useCallback(() => {
    const targetValues = activeQueryRef.current?.values || formValues;
    const targetLang = activeQueryRef.current?.lang || lang;
    void runLookup(targetValues, targetLang);
  }, [formValues, lang, runLookup]);

  const refreshDailyFortune = useCallback(
    (options?: LookupOptions) => {
      const targetValues = activeQueryRef.current?.values || formValues;
      const targetLang = options?.lang ?? lang;
      void fetchDailyForValues(targetValues, targetLang, options?.signal);
    },
    [formValues, lang, fetchDailyForValues]
  );

  useEffect(() => {
    if (didAutoRunRef.current) return;
    didAutoRunRef.current = true;

    const fromQuery = parseQueryParams();
    if (!fromQuery?.autoRun) return;
    const nextLang = fromQuery.lang || lang;

    const timerId = window.setTimeout(() => {
      void runLookup(fromQuery.values, nextLang);
    }, 0);

    return () => {
      window.clearTimeout(timerId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    prevLangRef.current = lang;
  }, [lang]);

  const summaryData: FortuneSummaryData | null = useMemo(() => {
    if (!mapped) return null;
    const backendEvents = extractBackendEvents(lastApiData);
    return {
      ...mapped.summary,
      weatherInfo: fetchedWeatherInfo || mapped.summary.weatherInfo || { main: '-', sub: '' },
      events:
        fetchedEvents && fetchedEvents.length > 0
          ? fetchedEvents
          : backendEvents || mapped.summary.events || [],
    };
  }, [mapped, lastApiData, fetchedWeatherInfo, fetchedEvents]);

  const handleSubmitForm = useCallback(
    (values: FortuneFormValues, options?: LookupOptions) => {
      const nextLang = options?.lang ?? lang;
      void runLookup(values, nextLang, options?.signal);
    },
    [runLookup, lang]
  );

  const handleReplayHistory = useCallback(
    (item: SkyHistoryItem) => {
      const nextLang = item.lang || lang;
      if (nextLang !== lang) setLang(nextLang);
      void runLookup(item.params, nextLang);
    },
    [runLookup, lang]
  );

  const handleClearHistory = useCallback(() => {
    setHistory(clearHistory());
  }, []);

  const handleShareResult = useCallback(async () => {
    if (!activeQuery) return;
    const { birthDate, calendar, targetYear, isLeapMonth } = activeQuery.values;
    const url = new URL(window.location.href);
    url.searchParams.set('birth', birthDate);
    url.searchParams.set('cal', calendar);
    url.searchParams.set('year', String(targetYear));
    url.searchParams.set('lang', activeQuery.lang);
    if (calendar === 'lunar' && isLeapMonth) {
      url.searchParams.set('leap', '1');
    } else {
      url.searchParams.delete('leap');
    }

    const shareUrl = url.toString();
    const gwaeLabel = (summaryData?.gwaeCode || '').trim();
    const shareText = `${targetYear}년 토정비결 (${birthDate})${gwaeLabel ? ` · ${gwaeLabel}` : ''}`;

    try {
      if (navigator.share) {
        await navigator.share({ title: '4SKY', text: shareText, url: shareUrl });
        setShareStatus('공유를 완료했습니다.');
        return;
      }
    } catch {
      // 공유 시트 취소 시 클립보드 복사로 폴백
    }

    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setShareStatus('공유 링크가 복사되었습니다.');
    } catch {
      setShareStatus(shareUrl);
    }
  }, [activeQuery, summaryData]);

  const prevEvent = useCallback(() => {
    const total = summaryData?.events.length ?? 0;
    if (total > 0) setEventIndex((prev) => (prev - 1 + total) % total);
  }, [summaryData]);

  const nextEvent = useCallback(() => {
    const total = summaryData?.events.length ?? 0;
    if (total > 0) setEventIndex((prev) => (prev + 1) % total);
  }, [summaryData]);

  return {
    lang,
    setLang,
    formValues,
    activeQuery,
    mapped,
    summaryData,
    isLoading,
    isWaking,
    errorMsg,
    eventIndex,
    dailyFortune,
    dailyLoading,
    isDailyWaking,
    dailyError,
    history,
    shareStatus,
    handleSubmitForm,
    retryLastLookup,
    refreshDailyFortune,
    handleReplayHistory,
    handleClearHistory,
    handleShareResult,
    prevEvent,
    nextEvent,
  };
}