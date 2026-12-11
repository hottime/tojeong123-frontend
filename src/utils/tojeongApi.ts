import { LangCode } from '../components/TojeongHeader';
import { FortuneFormValues } from '../components/FortuneForm';
import { FortuneSummaryData, ZodiacDisplay } from '../components/FortuneSummary';
import { FortuneDetailData, MonthlyFortuneItem } from '../components/FortuneDetail';

// 개발 모드에서 로컬 백엔드 참조하기 위한 설정 /.localapi 에서 값 넣어둠

const envApiBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const API_BASE_URL =
  envApiBase ||
  (import.meta.env.DEV ? '' : 'https://mcp-tojeong-backend.fly.dev');

const SUPPORTED_LANGS: LangCode[] = ['ko', 'en', 'zh', 'ja', 'es'];

export function normalizeLangCode(lang?: string | null): LangCode {
  if (!lang || typeof lang !== 'string') return 'ko';
  const base = lang.trim().toLowerCase().split('-')[0] as LangCode;
  return SUPPORTED_LANGS.includes(base) ? base : 'ko';
}

export const ZODIAC_ORDER = [
  'rat',
  'ox',
  'tiger',
  'rabbit',
  'dragon',
  'snake',
  'horse',
  'goat',
  'monkey',
  'rooster',
  'dog',
  'pig',
] as const;

export type ZodiacKey = (typeof ZODIAC_ORDER)[number];

export const ZODIAC_LABELS: Record<ZodiacKey, Record<LangCode, string>> = {
  rat: { ko: '자(쥐)', en: 'Rat', zh: '子(鼠)', ja: '子(ねずみ)', es: 'Rata' },
  ox: { ko: '축(소)', en: 'Ox', zh: '丑(牛)', ja: '丑(うし)', es: 'Buey' },
  tiger: { ko: '인(호랑이)', en: 'Tiger', zh: '寅(虎)', ja: '寅(とら)', es: 'Tigre' },
  rabbit: { ko: '묘(토끼)', en: 'Rabbit', zh: '卯(兔)', ja: '卯(うさぎ)', es: 'Conejo' },
  dragon: { ko: '진(용)', en: 'Dragon', zh: '辰(龙)', ja: '辰(たつ)', es: 'Dragón' },
  snake: { ko: '사(뱀)', en: 'Snake', zh: '巳(蛇)', ja: '巳(へび)', es: 'Serpiente' },
  horse: { ko: '오(말)', en: 'Horse', zh: '午(马)', ja: '午(うま)', es: 'Caballo' },
  goat: { ko: '미(양)', en: 'Goat', zh: '未(羊)', ja: '未(ひつじ)', es: 'Cabra' },
  monkey: { ko: '신(원숭이)', en: 'Monkey', zh: '申(猴)', ja: '申(さる)', es: 'Mono' },
  rooster: { ko: '유(닭)', en: 'Rooster', zh: '酉(鸡)', ja: '酉(とり)', es: 'Gallo' },
  dog: { ko: '술(개)', en: 'Dog', zh: '戌(狗)', ja: '戌(いぬ)', es: 'Perro' },
  pig: { ko: '해(돼지)', en: 'Pig', zh: '亥(猪)', ja: '亥(いのしし)', es: 'Cerdo' },
};

export const WEEKDAYS: Record<LangCode, string[]> = {
  ko: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  zh: ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
  ja: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
  es: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
};

interface MapLabels {
  gwaeParts: (sang: unknown, jung: unknown, ha: unknown) => string;
  gwaeCode: (codeStr: string) => string;
  cachedModern: string;
  aiModern: (provider?: string) => string;
  rawOnly: string;
  calMain: (wd: string, mo: number, mWeek: number, yWeek: number) => string;
  lunarLeap: string;
  lunarPlain: string;
  monthTitle: (m: number) => string;
  disclaimer: string;
}

const MAP_LABELS: Record<LangCode, MapLabels> = {
  ko: {
    gwaeParts: (sang, jung, ha) =>
      `상괘 ${sang ?? '-'} · 중괘 ${jung ?? '-'} · 하괘 ${ha ?? '-'}`,
    gwaeCode: (codeStr) => `${codeStr}괘`,
    cachedModern: '현대어 풀이 · 캐시',
    aiModern: (provider) => `현대어 풀이 · ${provider || 'AI'}`,
    rawOnly: '결정론 원문',
    calMain: (wd, mo, mWeek, yWeek) => `${wd} · ${mo}월 ${mWeek}째 주 (W${yWeek})`,
    lunarLeap: 'Lunar Leap',
    lunarPlain: 'Lunar',
    monthTitle: (m) => `${m}월`,
    disclaimer:
      '전통 세시풍속 기반 참고용 운세 데이터 및 풀이이며 미래를 보장하지 않습니다.',
  },
  en: {
    gwaeParts: (sang, jung, ha) =>
      `Upper ${sang ?? '-'} · Middle ${jung ?? '-'} · Lower ${ha ?? '-'}`,
    gwaeCode: (codeStr) => `Gwae ${codeStr}`,
    cachedModern: 'Modern Reading · Cached',
    aiModern: (provider) => `Modern Reading · ${provider || 'AI'}`,
    rawOnly: 'Classical Original',
    calMain: (wd, mo, mWeek, yWeek) =>
      `${wd} · Month ${mo}, Week ${mWeek} (W${yWeek})`,
    lunarLeap: 'Lunar Leap',
    lunarPlain: 'Lunar',
    monthTitle: (m) => `Month ${m}`,
    disclaimer:
      'For traditional seasonal reference only; does not guarantee future outcomes.',
  },
  zh: {
    gwaeParts: (sang, jung, ha) =>
      `上卦 ${sang ?? '-'} · 中卦 ${jung ?? '-'} · 下卦 ${ha ?? '-'}`,
    gwaeCode: (codeStr) => `第${codeStr}卦`,
    cachedModern: '现代解读 · 缓存',
    aiModern: (provider) => `现代解读 · ${provider || 'AI'}`,
    rawOnly: '传统原文',
    calMain: (wd, mo, mWeek, yWeek) =>
      `${wd} · ${mo}月第${mWeek}周 (W${yWeek})`,
    lunarLeap: '闰月农历',
    lunarPlain: '农历',
    monthTitle: (m) => `${m}月`,
    disclaimer:
      '内容基于传统岁时风俗参考，不保证未来实际结果。',
  },
  ja: {
    gwaeParts: (sang, jung, ha) =>
      `上卦 ${sang ?? '-'} · 中卦 ${jung ?? '-'} · 下卦 ${ha ?? '-'}`,
    gwaeCode: (codeStr) => `${codeStr}卦`,
    cachedModern: '現代語解説 · キャッシュ',
    aiModern: (provider) => `現代語解説 · ${provider || 'AI'}`,
    rawOnly: '伝統原文',
    calMain: (wd, mo, mWeek, yWeek) =>
      `${wd} · ${mo}月第${mWeek}週 (W${yWeek})`,
    lunarLeap: '閏旧暦',
    lunarPlain: '旧暦',
    monthTitle: (m) => `${m}月`,
    disclaimer:
      '伝統的な歳時風俗に基づく参考情報であり、将来の結果を保証するものではありません。',
  },
  es: {
    gwaeParts: (sang, jung, ha) =>
      `Superior ${sang ?? '-'} · Medio ${jung ?? '-'} · Inferior ${ha ?? '-'}`,
    gwaeCode: (codeStr) => `Gwae ${codeStr}`,
    cachedModern: 'Lectura Moderna · Caché',
    aiModern: (provider) => `Lectura Moderna · ${provider || 'AI'}`,
    rawOnly: 'Texto Original',
    calMain: (wd, mo, mWeek, yWeek) =>
      `${wd} · Mes ${mo}, Sem. ${mWeek} (W${yWeek})`,
    lunarLeap: 'Lunar Bisiesto',
    lunarPlain: 'Lunar',
    monthTitle: (m) => `Mes ${m}`,
    disclaimer:
      'Solo como referencia tradicional; no garantiza resultados futuros.',
  },
};

export interface DateParts {
  y: number;
  mo: number;
  d: number;
  dt: Date;
}

export function parseDateParts(str: unknown): DateParts | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return null;
  }
  return { y, mo, d, dt };
}

export function formatYmd(val: any): string {
  if (!val) return '';
  if (typeof val === 'string') {
    const p = parseDateParts(val);
    return p
      ? `${p.y}-${String(p.mo).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
      : '';
  }
  if (typeof val === 'object' && val.year && val.month && val.day) {
    return `${val.year}-${String(val.month).padStart(2, '0')}-${String(val.day).padStart(2, '0')}`;
  }
  return '';
}

function buildZodiacDisplay(
  animal: string | null | undefined,
  _roleText: string,
  lang: LangCode
): ZodiacDisplay {
  const key = animal as ZodiacKey;
  const entry = key ? ZODIAC_LABELS[key] : null;
  if (!key || !entry) {
    return { visible: false, label: '', img: '' };
  }

  const imgUrl = new URL(`../assets/zodiac/${key}.svg`, import.meta.url).href;

  return {
    visible: true,
    label: entry[lang] || entry.ko,
    img: imgUrl,
  };
}

export async function requestTojeongFortune(
  formValues: FortuneFormValues,
  lang: LangCode,
  signal?: AbortSignal
): Promise<any> {
  const normalizedLang = normalizeLangCode(lang);
  const payload = {
    birth_date: formValues.birthDate,
    calendar: formValues.calendar,
    is_leap_month: Boolean(formValues.isLeapMonth),
    target_year: Number(formValues.targetYear || 2027),
    include_modern: Boolean(formValues.includeModern),
    lang: normalizedLang,
  };

  const endpoint = `${API_BASE_URL}/api/tojeong/fortune`;
  const res = await fetch(endpoint, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawText = await res.text();
  let data: any = null;

  if (rawText) {
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(
        `JSON 파싱 실패 (HTTP ${res.status}): ${rawText.slice(0, 120)}`
      );
    }
  }

  if (!res.ok) {
    throw new Error(
      data?.error || data?.message || `조회 실패 (HTTP ${res.status})`
    );
  }

  if (!data) {
    throw new Error(
      `서버에서 빈 응답을 반환했습니다 (HTTP ${res.status}, 경로: ${endpoint})`
    );
  }

  return data;
}

export function mapFortuneResponse(
  data: any,
  formValues: FortuneFormValues,
  lang: LangCode,
  showOriginal: boolean
): {
  summary: FortuneSummaryData;
  detail: FortuneDetailData;
} {
  const activeLang = normalizeLangCode(lang);
  const labels = MAP_LABELS[activeLang] || MAP_LABELS.ko;

  const raw = data?.raw || {};
  const input = raw.input || {};
  const modern = data?.modern_reading;

  const inputDateStr = formatYmd(input.birth_date || formValues.birthDate);
  const calMode = input.calendar || formValues.calendar || 'solar';
  const isLeap = Boolean(input.is_leap_month ?? formValues.isLeapMonth);

  const solarDateStr =
    formatYmd(
      data?.solar_date ||
        data?.birth_solar ||
        raw?.solar_date ||
        raw?.birth_solar ||
        input?.solar_date ||
        input?.birth_solar
    ) || inputDateStr;

  const lunarDateStr =
    calMode === 'lunar'
      ? formatYmd(
          data?.lunar_date || data?.birth_lunar || raw?.lunar_date || input?.birth_lunar
        ) || inputDateStr
      : formatYmd(
          data?.lunar_date || data?.birth_lunar || raw?.lunar_date || input?.birth_lunar
        );

  const parsed = parseDateParts(solarDateStr);
  let calMain = '-';
  let calSub = '';
  if (parsed) {
    const { y, mo, d, dt } = parsed;
    const wd = (WEEKDAYS[activeLang] || WEEKDAYS.ko)[dt.getUTCDay()];
    const mWeek = Math.ceil(d / 7);
    const startY = new Date(Date.UTC(y, 0, 1));
    const doy = Math.floor((dt.getTime() - startY.getTime()) / 86400000) + 1;
    const yWeek = Math.ceil((doy + startY.getUTCDay()) / 7);
    calMain = labels.calMain(wd, mo, mWeek, yWeek);
    const lunarLabel = isLeap ? labels.lunarLeap : labels.lunarPlain;
    const lunarTag = lunarDateStr ? ` · ${lunarLabel} ${lunarDateStr}` : '';
    calSub = `Solar ${solarDateStr}${lunarTag}`;
  }

  const bParsed = parseDateParts(input.birth_date || formValues.birthDate);
  const bYear = input.birth_lunar?.year || bParsed?.y;
  const birthAnimal =
    typeof bYear === 'number' && Number.isInteger(bYear)
      ? ZODIAC_ORDER[(((bYear - 4) % 12) + 12) % 12]
      : null;
  const gwaeAnimal = raw.zodiac?.animal || null;

  const codeStr = raw.gwae_code || raw.code || '';
  const hasModern = Boolean(modern?.ok && modern.summary);

  const months: MonthlyFortuneItem[] = [];
  for (let m = 1; m <= 12; m++) {
    const k = String(m);
    const rm = raw.months?.[k] || '';
    const mm = modern?.ok ? modern.monthly_guide?.[k] : '';
    const showRm = (showOriginal || !mm) && Boolean(rm);
    months.push({
      month: m,
      title: labels.monthTitle(m),
      summary: mm || (showRm ? rm : ''),
      detail: mm && showRm ? rm : undefined,
    });
  }

  return {
    summary: {
      gwaeParts: labels.gwaeParts(raw.sang, raw.jung, raw.ha),
      gwaeCode: codeStr ? labels.gwaeCode(codeStr) : '---',
      cacheBadge: modern?.ok
        ? modern.cached
          ? labels.cachedModern
          : labels.aiModern(modern.provider)
        : labels.rawOnly,
      birthZodiac: buildZodiacDisplay(birthAnimal, '내 띠', activeLang),
      gwaeZodiac: buildZodiacDisplay(gwaeAnimal, '괘·연도', activeLang),
      calendarInfo: { main: calMain, sub: calSub },
      weatherInfo: { main: '-', sub: '' },
      events: [{ main: '-', sub: '' }],
    },
    detail: {
      modernSummary: hasModern ? modern.summary : '',
      rawChongun: (showOriginal || !hasModern) && raw.chongun ? raw.chongun : '',
      months,
      disclaimer: data?.disclaimer || labels.disclaimer,
    },
  };
}