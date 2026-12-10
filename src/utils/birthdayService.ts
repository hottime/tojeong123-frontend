import type { LangCode } from './i18n';

export interface BirthdayCardItem {
  main: string;
  sub: string;
  url?: string;
  source?: string;
  sourceLabel?: string;
}

export interface BirthdayCalendarInfo {
  main: string;
  sub: string;
  solarDate: string;
  lunarDate: string;
}

const WEEKDAY_LABELS: Record<LangCode, string[]> = {
  ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  ja: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

const FALLBACK_EVENTS: Record<LangCode, { main: string; subLine1: string }[]> = {
  ko: [
    {
      main: '기록된 주요 사건 없음',
      subLine1: '해당 날짜 및 인접일 기준 등록된 기록이 없습니다.',
    },
  ],
  en: [
    {
      main: 'No major recorded events',
      subLine1: 'No recorded events found for this date or nearby days.',
    },
  ],
  zh: [
    {
      main: '暂无主要历史事件',
      subLine1: '该日期及相邻日期暂无收录记录。',
    },
  ],
  ja: [
    {
      main: '記録された主な出来事なし',
      subLine1: '該当する日付および近隣日の記録はありません。',
    },
  ],
  es: [
    {
      main: 'Sin eventos destacados registrados',
      subLine1: 'No hay registros para esta fecha ni días cercanos.',
    },
  ],
};

const NEARBY_DAY_OFFSETS = [0, -1, 1, -2, 2, -3, 3];

function joinTwoLines(line1: string, line2?: string): string {
  const clean1 = (line1 || '').trim();
  const clean2 = (line2 || '').trim();
  if (clean1 && clean2) return `${clean1}\n${clean2}`;
  return clean1 || clean2 || '';
}

function getSourcePrefix(lang: LangCode): string {
  switch (lang) {
    case 'en':
      return 'Source';
    case 'zh':
      return '来源';
    case 'ja':
      return '出典';
    case 'es':
      return 'Fuente';
    default:
      return '출처';
  }
}

function getWeatherSourceLabel(lang: LangCode): string {
  return `${getSourcePrefix(lang)}: Open-Meteo`;
}

function getEventSourceLabel(lang: LangCode): string {
  return `${getSourcePrefix(lang)}: Wikipedia`;
}

function formatNearbyNote(
  lang: LangCode,
  matchedDateLabel: string,
  offsetDays: number
): string {
  if (offsetDays === 0) {
    return matchedDateLabel;
  }
  switch (lang) {
    case 'en':
      return `Nearby ${matchedDateLabel}`;
    case 'zh':
      return `邻近日期 ${matchedDateLabel}`;
    case 'ja':
      return `近隣日 ${matchedDateLabel}`;
    case 'es':
      return `Día cercano ${matchedDateLabel}`;
    default:
      return `인접일 ${matchedDateLabel}`;
  }
}

function parseIsoDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function shiftMonthDay(
  utcDate: Date,
  offsetDays: number
): { mm: string; dd: string; label: string } {
  const shifted = new Date(
    Date.UTC(
      utcDate.getUTCFullYear(),
      utcDate.getUTCMonth(),
      utcDate.getUTCDate() + offsetDays
    )
  );
  const mm = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(shifted.getUTCDate()).padStart(2, '0');
  return {
    mm,
    dd,
    label: `${mm}/${dd}`,
  };
}

function getIsoWeekNumber(utcDate: Date): number {
  const temp = new Date(
    Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), utcDate.getUTCDate())
  );
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  return Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function getMonthWeekOrder(utcDate: Date): number {
  const dayOfMonth = utcDate.getUTCDate();
  const firstDayWeekday = new Date(
    Date.UTC(utcDate.getUTCFullYear(), utcDate.getUTCMonth(), 1)
  ).getUTCDay();
  return Math.ceil((dayOfMonth + firstDayWeekday) / 7);
}

/**
 * 양력/음력 날짜 기준 요일·몇째 주·주차와 Solar/Lunar 두 줄 정보를 생성합니다.
 */
export function buildBirthdayCalendarInfo(
  solarDate: string,
  lunarDate: string,
  lang: LangCode = 'ko'
): BirthdayCalendarInfo {
  const parsed = parseIsoDate(solarDate);
  const safeSolar = solarDate || '-';
  const safeLunar = lunarDate || '-';

  if (!parsed) {
    return {
      main: '-',
      sub: joinTwoLines(`Solar ${safeSolar}`, `Lunar ${safeLunar}`),
      solarDate: safeSolar,
      lunarDate: safeLunar,
    };
  }

  const weekday =
    WEEKDAY_LABELS[lang]?.[parsed.getUTCDay()] ?? WEEKDAY_LABELS.ko[parsed.getUTCDay()];
  const monthNum = parsed.getUTCMonth() + 1;
  const monthWeek = getMonthWeekOrder(parsed);
  const isoWeek = getIsoWeekNumber(parsed);

  let mainText = `${weekday} · ${monthNum}월 ${monthWeek}째 주 (W${isoWeek})`;
  if (lang === 'en') {
    mainText = `${weekday} · Week ${monthWeek} of ${parsed.toLocaleString('en-US', {
      month: 'short',
      timeZone: 'UTC',
    })} (W${isoWeek})`;
  } else if (lang === 'ja') {
    mainText = `${weekday} · ${monthNum}月第${monthWeek}週 (W${isoWeek})`;
  } else if (lang === 'zh') {
    mainText = `${weekday} · ${monthNum}月第${monthWeek}周 (W${isoWeek})`;
  } else if (lang === 'es') {
    mainText = `${weekday} · Semana ${monthWeek} del mes ${monthNum} (W${isoWeek})`;
  }

  return {
    main: mainText,
    sub: joinTwoLines(`Solar ${safeSolar}`, `Lunar ${safeLunar}`),
    solarDate: safeSolar,
    lunarDate: safeLunar,
  };
}

/**
 * 해당 날짜 기준 날씨 정보를 조회합니다.
 * sub 1줄: 기준/강수 정보, 2줄: 출처
 */
export async function fetchBirthdayWeather(
  solarDate: string,
  lang: LangCode = 'ko',
  latitude = 37.5665,
  longitude = 126.978
): Promise<BirthdayCardItem> {
  const parsed = parseIsoDate(solarDate);
  if (!parsed) {
    return { main: '-', sub: '' };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);

    const url =
      `https://archive-api.open-meteo.com/v1/archive` +
      `?latitude=${latitude}&longitude=${longitude}` +
      `&start_date=${solarDate}&end_date=${solarDate}` +
      `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum` +
      `&timezone=Asia%2FSeoul`;

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) {
      return { main: '-', sub: '' };
    }

    const json = await res.json();
    const maxArr: number[] | undefined = json?.daily?.temperature_2m_max;
    const minArr: number[] | undefined = json?.daily?.temperature_2m_min;
    const rainArr: number[] | undefined = json?.daily?.precipitation_sum;

    if (
      Array.isArray(maxArr) &&
      Array.isArray(minArr) &&
      typeof maxArr[0] === 'number' &&
      typeof minArr[0] === 'number'
    ) {
      const minC = Math.round(minArr[0]);
      const maxC = Math.round(maxArr[0]);
      const rainMm = typeof rainArr?.[0] === 'number' ? rainArr[0] : 0;

      const rainText =
        rainMm > 0
          ? lang === 'en'
            ? `Rain ${rainMm.toFixed(1)}mm`
            : `강수 ${rainMm.toFixed(1)}mm`
          : lang === 'en'
            ? 'Dry / No rain'
            : '강수 없음';

      const line1 =
        lang === 'en'
          ? `Seoul · ${rainText}`
          : lang === 'zh'
            ? `首尔基准 · ${rainText}`
            : lang === 'ja'
              ? `ソウル基準 · ${rainText}`
              : lang === 'es'
                ? `Seúl · ${rainText}`
                : `서울 기준 · ${rainText}`;

      const line2 = getWeatherSourceLabel(lang);

      return {
        main: `${minC}°C ~ ${maxC}°C`,
        sub: joinTwoLines(line1, line2),
      };
    }

    return { main: '-', sub: '' };
  } catch {
    return { main: '-', sub: '' };
  }
}

interface RawWikiPage {
  title?: string;
  content_urls?: {
    desktop?: { page?: string };
    mobile?: { page?: string };
  };
}

interface RawWikiEvent {
  year?: number;
  text?: string;
  pages?: RawWikiPage[];
}

async function fetchWikiEventsForDay(
  wikiLang: 'ko' | 'en' | 'zh' | 'ja' | 'es',
  mm: string,
  dd: string,
  displayLang: LangCode,
  sourceLabel: string,
  offsetDays: number,
  targetYear: number
): Promise<BirthdayCardItem[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const url = `https://${wikiLang}.wikipedia.org/api/rest_v1/feed/onthisday/events/${mm}/${dd}`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return [];

    const data = await res.json();
    const rawEvents: RawWikiEvent[] = Array.isArray(data?.events) ? data.events : [];
    const dateNote = formatNearbyNote(displayLang, `${mm}/${dd}`, offsetDays);

    const sorted = [...rawEvents]
      .filter((ev) => typeof ev?.text === 'string' && ev.text.trim().length > 0)
      .sort((a, b) => {
        const yearA = typeof a.year === 'number' ? a.year : 9999;
        const yearB = typeof b.year === 'number' ? b.year : 9999;
        const diffA = Math.abs(yearA - targetYear);
        const diffB = Math.abs(yearB - targetYear);
        if (diffA !== diffB) return diffA - diffB;
        return yearA - yearB;
      });

    return sorted.slice(0, 5).map((ev) => {
      const text = summarizeEventText(ev.text as string, 78);
      const yearLabel =
        typeof ev.year === 'number'
          ? displayLang === 'en'
            ? `Year ${ev.year}`
            : `${ev.year}년`
          : '';

      const line1 = yearLabel ? `${yearLabel} · ${dateNote}` : dateNote;
      const firstPage = Array.isArray(ev.pages) ? ev.pages[0] : undefined;
      const sourceUrl =
        firstPage?.content_urls?.desktop?.page ||
        firstPage?.content_urls?.mobile?.page ||
        `https://${wikiLang}.wikipedia.org/wiki/${mm}월_${Number(dd)}일`;

      return {
        main: text,
        sub: joinTwoLines(line1, sourceLabel),
        url: sourceUrl,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 선택한 언어(lang) 기준 날짜 기록을 먼저 조회하고, 없으면 인접한 날(±1~±3일)로 넓혀 조회합니다.
 * sub 1줄: 안내 문구, 2줄: 출처
 */
export async function loadBirthdayEvents(
  solarDate: string,
  lang: LangCode = 'ko'
): Promise<BirthdayCardItem[]> {
  const sourceLabel = getEventSourceLabel(lang);
  const fallbackList: BirthdayCardItem[] = (FALLBACK_EVENTS[lang] ?? FALLBACK_EVENTS.ko).map(
    (item) => ({
      main: item.main,
      sub: joinTwoLines(item.subLine1, sourceLabel),
    })
  );

  const parsed = parseIsoDate(solarDate);
  if (!parsed) {
    return fallbackList;
  }

  const targetYear = parsed.getUTCFullYear();
  const primaryWikiLang: LangCode =
    lang === 'en' || lang === 'zh' || lang === 'ja' || lang === 'es' ? lang : 'ko';

  for (const offset of NEARBY_DAY_OFFSETS) {
    const { mm, dd } = shiftMonthDay(parsed, offset);

    let items = await fetchWikiEventsForDay(
      primaryWikiLang,
      mm,
      dd,
      lang,
      sourceLabel,
      offset,
      targetYear
    );

    if (items.length === 0 && primaryWikiLang !== 'en') {
      items = await fetchWikiEventsForDay(
        'en',
        mm,
        dd,
        lang,
        sourceLabel,
        offset,
        targetYear
      );
    }

    if (items.length > 0) {
      return items;
    }
  }

  return fallbackList;
}

function formatBackendEventSub(
  ev: BirthdayCardItem & { source_label?: string; provider?: string }
): string {
  const existingSub = (ev.sub || '').replace(/\r\n/g, '\n').trim();
  const backendSource = (
    ev.source ||
    ev.sourceLabel ||
    ev.source_label ||
    ev.provider ||
    ''
  ).trim();

  if (existingSub.includes('\n')) {
    return existingSub;
  }

  if (backendSource) {
    const normalizedSource = /^(출처|source|来源|出典|fuente)\s*:/i.test(backendSource)
      ? backendSource
      : backendSource;

    if (existingSub && !existingSub.includes(backendSource)) {
      return joinTwoLines(existingSub, normalizedSource);
    }
    return existingSub || normalizedSource;
  }

  const matchInlineSource = /^(.+?)\s+·\s+((?:출처|Source|来源|出典|Fuente)\s*:.+)$/i.exec(
    existingSub
  );
  if (matchInlineSource) {
    return joinTwoLines(matchInlineSource[1], matchInlineSource[2]);
  }

  return existingSub;
}

/**
 * 백엔드(/fortune)에서 내려준 historical_events를 우선 사용하고,
 * 데이터가 없을 경우(예: 2000년대 이후) 기존 위키피디아 조회로 폴백합니다.
 * 백엔드가 준 출처 정보는 덮어쓰지 않고 그대로 유지합니다.
 */
export async function resolveBirthdayEvents(
  backendEvents: BirthdayCardItem[] | undefined,
  solarDate: string,
  lang: LangCode = 'ko'
): Promise<BirthdayCardItem[]> {
  if (Array.isArray(backendEvents) && backendEvents.length > 0) {
    return backendEvents.map((ev) => ({
      ...ev,
      sub: formatBackendEventSub(ev),
    }));
  }

  return await loadBirthdayEvents(solarDate, lang);
}

function summarizeEventText(rawText: string, maxChars = 78): string {
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '-';

  const firstSentenceMatch = /^(.+?[.!?])(\s|$)/.exec(cleaned);
  const candidate =
    firstSentenceMatch &&
    firstSentenceMatch[1].length >= 24 &&
    firstSentenceMatch[1].length <= maxChars + 12
      ? firstSentenceMatch[1]
      : cleaned;

  if (candidate.length <= maxChars) {
    return candidate;
  }

  const sliced = candidate.slice(0, maxChars);
  const lastSpace = sliced.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxChars * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}…`;
}