import { useCallback, useEffect, useMemo, useState } from 'react';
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

  const fetchDailyForValues = useCallback(
    async (values: FortuneFormValues, targetLang: LangCode) => {
      setDailyLoading(true);
      setDailyError('');
      try {
        const today = getTodayKstYmd();
        const res = await requestDailyFortune({
          birthDate: values.birthDate,
          calendar: values.calendar,
          isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
          date: today,
          lang: targetLang,
        });
        setDailyFortune(res);
      } catch (err: any) {
        setDailyError(err?.message || '오늘의 운세 조회 중 오류가 발생했습니다.');
      } finally {
        setDailyLoading(false);
      }
    },
    []
  );

  const runLookup = useCallback(
    async (values: FortuneFormValues, targetLang: LangCode) => {
      const normalizedValues: FortuneFormValues = {
        ...values,
        isLeapMonth: values.calendar === 'solar' ? false : values.isLeapMonth,
      };

      setFormValues(normalizedValues);
      savePrefs(normalizedValues);
      setIsLoading(true);
      setErrorMsg('');
      setShareStatus('');
      setEventIndex(0);

      try {
        const data = await requestTojeongFortune(normalizedValues, targetLang);
        setLastApiData(data);
        setActiveQuery({ values: normalizedValues, lang: targetLang });
        void fetchDailyForValues(normalizedValues, targetLang);
      } catch (err: any) {
        setErrorMsg(err?.message || '조회 중 오류가 발생했습니다.');
      } finally {
        setIsLoading(false);
      }
    },
    [fetchDailyForValues]
  );

  const refreshDailyFortune = useCallback(() => {
    const targetValues = activeQuery?.values || formValues;
    const targetLang = activeQuery?.lang || lang;
    void fetchDailyForValues(targetValues, targetLang);
  }, [activeQuery, formValues, lang, fetchDailyForValues]);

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
    (values: FortuneFormValues) => {
      void runLookup(values, lang);
    },
    [runLookup, lang]
  );

  const handleReplayHistory = useCallback(
    (item: SkyHistoryItem) => {
      if (item.lang !== lang) setLang(item.lang);
      void runLookup(item.params, item.lang);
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