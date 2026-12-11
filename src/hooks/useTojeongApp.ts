import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { LangCode } from '../utils/i18n';
import type { FortuneFormValues } from '../components/FortuneForm';
import type { FortuneSummaryData } from '../components/FortuneSummary';
import {
  formatYmd,
  mapFortuneResponse,
  parseDateParts,
  requestTojeongFortune,
} from '../utils/tojeongApi';
import {
  getTodayKstYmd,
  requestDailyFortune,
  type DailyFortuneResult,
} from '../utils/dailyFortuneApi';
import {
  fetchBirthdayWeather,
  resolveBirthdayEvents,
  type BirthdayCardItem,
} from '../utils/birthdayService';
import {
  buildHistoryId,
  clearHistory,
  loadHistory,
  loadSavedPrefs,
  savePrefs,
  upsertHistoryItem,
} from '../storage/skyStorage';
import type { ActiveLookupQuery, SkyHistoryItem } from '../types/fortune';

export const DEFAULT_FORM_VALUES: FortuneFormValues = {
  birthDate: '1970-09-16',
  calendar: 'lunar',
  targetYear: 2027,
  isLeapMonth: false,
  includeModern: true,
};

const VALID_LANGS: LangCode[] = ['ko', 'en', 'zh', 'ja', 'es'];

export interface LookupOptions {
  lang?: LangCode;
  signal?: AbortSignal;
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

export function useTojeongApp() {
  const [lang, setLang] = useState<LangCode>('ko');
  const [formValues, setFormValues] = useState<FortuneFormValues>(() => {
    const fromQuery = parseQueryParams();
    return fromQuery ? fromQuery.values : loadSavedPrefs(DEFAULT_FORM_VALUES);
  });

  const [activeQuery, setActiveQuery] = useState<ActiveLookupQuery | null>(null);
  const [lastApiData, setLastApiData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [eventIndex, setEventIndex] = useState<number>(0);

  const [dailyFortune, setDailyFortune] = useState<DailyFortuneResult | null>(null);
  const [dailyLoading, setDailyLoading] = useState<boolean>(false);
  const [dailyError, setDailyError] = useState<string>('');

  const [history, setHistory] = useState<SkyHistoryItem[]>(() => loadHistory());
  const [shareStatus, setShareStatus] = useState<string>('');

  const [weatherInfo, setWeatherInfo] = useState<BirthdayCardItem>({ main: '-', sub: '' });
  const [events, setEvents] = useState<BirthdayCardItem[]>([]);

  // 진행 중 요청 취소 및 최신 요청 순서 보장용 Ref
  const mainAbortRef = useRef<AbortController | null>(null);
  const dailyAbortRef = useRef<AbortController | null>(null);
  const mainSeqRef = useRef<number>(0);
  const dailySeqRef = useRef<number>(0);
  const prevLangRef = useRef<LangCode | null>(null);
  const activeQueryRef = useRef<ActiveLookupQuery | null>(null);

  activeQueryRef.current = activeQuery;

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
      setDailyError('');

      try {
        const today = getTodayKstYmd();
        const res = await (requestDailyFortune as any)({
          birthDate: values.birthDate,
          calendar: values.calendar,
          isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
          date: today,
          lang: targetLang,
          signal,
        });

        if (signal.aborted || seq !== dailySeqRef.current) return;

        if (res && typeof res === 'object' && res.ok === false) {
          setDailyError(
            extractErrorMessage(res, '오늘의 운세 조회 중 오류가 발생했습니다.')
          );
          setDailyFortune(null);
          return;
        }

        const payload =
          res && typeof res === 'object' && 'data' in res && res.data ? res.data : res;
        setDailyFortune(payload);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal.aborted) return;
        if (seq === dailySeqRef.current) {
          setDailyError(
            extractErrorMessage(err, '오늘의 운세 조회 중 오류가 발생했습니다.')
          );
        }
      } finally {
        if (seq === dailySeqRef.current) {
          setDailyLoading(false);
        }
      }
    },
    []
  );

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
      setErrorMsg('');
      setShareStatus('');
      setEventIndex(0);

      try {
        const data = await (requestTojeongFortune as any)(
          normalizedValues,
          targetLang,
          signal
        );

        if (signal.aborted || seq !== mainSeqRef.current) return;

        setLastApiData(data);
        setActiveQuery({ values: normalizedValues, lang: targetLang });
        void fetchDailyForValues(normalizedValues, targetLang, signal);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === 'AbortError' || signal.aborted) return;
        if (seq === mainSeqRef.current) {
          setErrorMsg(extractErrorMessage(err, '조회 중 오류가 발생했습니다.'));
        }
      } finally {
        if (seq === mainSeqRef.current) {
          setIsLoading(false);
        }
      }
    },
    [fetchDailyForValues]
  );

  const refreshDailyFortune = useCallback(
    (options?: LookupOptions) => {
      const targetValues = activeQueryRef.current?.values || formValues;
      const targetLang = options?.lang ?? lang;
      void fetchDailyForValues(targetValues, targetLang, options?.signal);
    },
    [formValues, lang, fetchDailyForValues]
  );

  // 초기 URL 쿼리 파라미터 반영
  useEffect(() => {
    const fromQuery = parseQueryParams();
    if (!fromQuery) return;
    const nextLang = fromQuery.lang || lang;
    if (fromQuery.lang) setLang(fromQuery.lang);
    if (fromQuery.autoRun) {
      void runLookup(fromQuery.values, nextLang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 실제 lang 값이 변경될 때만 기존 조회 조건 기준으로 1회 재조회
  useEffect(() => {
    if (prevLangRef.current === null) {
      prevLangRef.current = lang;
      return;
    }

    if (prevLangRef.current === lang) {
      return;
    }
    prevLangRef.current = lang;

    const currentQuery = activeQueryRef.current;
    if (!currentQuery?.values) return;

    void runLookup(currentQuery.values, lang);
  }, [lang, runLookup]);

  const mapped = useMemo(() => {
    if (!lastApiData || !activeQuery) return null;
    return mapFortuneResponse(lastApiData, activeQuery.values, activeQuery.lang, true);
  }, [lastApiData, activeQuery]);

  useEffect(() => {
    if (!mapped || !activeQuery) return;
    const calLabel = activeQuery.values.calendar === 'lunar' ? '음' : '양';
    const summaryTitle = `${activeQuery.values.birthDate}(${calLabel}) · ${activeQuery.values.targetYear}`;
    const gwaeLabel = (mapped.summary?.gwaeCode || '').trim();
    const modernLead = (mapped.detail?.modernSummary || '').split(/[.!?]\s/)[0].trim();
    const headline =
      [gwaeLabel, modernLead].filter(Boolean).join(' · ') ||
      `${activeQuery.values.targetYear}년 풀이`;

    const updated = upsertHistoryItem({
      id: buildHistoryId(activeQuery.values, activeQuery.lang),
      params: activeQuery.values,
      lang: activeQuery.lang,
      summaryTitle,
      headline,
      viewedAt: new Date().toISOString(),
    });
    setHistory(updated);
  }, [mapped, activeQuery]);

  useEffect(() => {
    if (!mapped || !lastApiData || !activeQuery) {
      setWeatherInfo({ main: '-', sub: '' });
      setEvents([]);
      return;
    }

    let cancelled = false;
    const solarDate = resolveSolarDate(activeQuery.values, lastApiData, mapped.summary);
    const backendEvents = extractBackendEvents(lastApiData);

    setWeatherInfo(mapped.summary.weatherInfo || { main: '-', sub: '' });
    setEvents(backendEvents || mapped.summary.events || []);

    (async () => {
      const [weatherRes, eventsRes] = await Promise.allSettled([
        fetchBirthdayWeather(solarDate, activeQuery.lang),
        resolveBirthdayEvents(backendEvents, solarDate, activeQuery.lang),
      ]);

      if (cancelled) return;

      if (
        weatherRes.status === 'fulfilled' &&
        weatherRes.value?.main &&
        weatherRes.value.main !== '-'
      ) {
        setWeatherInfo(weatherRes.value);
      }

      if (
        eventsRes.status === 'fulfilled' &&
        Array.isArray(eventsRes.value) &&
        eventsRes.value.length > 0
      ) {
        setEvents(eventsRes.value);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [lastApiData, mapped, activeQuery]);

  const summaryData: FortuneSummaryData | null = useMemo(() => {
    if (!mapped) return null;
    return {
      ...mapped.summary,
      weatherInfo,
      events: events.length > 0 ? events : mapped.summary.events,
    };
  }, [mapped, weatherInfo, events]);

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
    errorMsg,
    eventIndex,
    dailyFortune,
    dailyLoading,
    dailyError,
    history,
    shareStatus,
    handleSubmitForm,
    refreshDailyFortune,
    handleReplayHistory,
    handleClearHistory,
    handleShareResult,
    prevEvent,
    nextEvent,
  };
}