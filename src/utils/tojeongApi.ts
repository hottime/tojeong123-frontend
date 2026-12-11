import { LangCode } from '../components/TojeongHeader';
import { FortuneFormValues } from '../components/FortuneForm';
import { FortuneSummaryData, ZodiacDisplay } from '../components/FortuneSummary';
import { FortuneDetailData, MonthlyFortuneItem } from '../components/FortuneDetail';

// 개발 모드에서 로컬 백앤드 참조하기 위한 설정 /.localapi 에서 값 넣어둠

const envApiBase = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');

export const API_BASE_URL =
  envApiBase ||
  (import.meta.env.DEV ? '' : 'https://mcp-tojeong-backend.fly.dev');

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
  roleText: string,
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
  lang: LangCode
): Promise<any> {
  const payload = {
    birth_date: formValues.birthDate,
    calendar: formValues.calendar,
    is_leap_month: Boolean(formValues.isLeapMonth),
    target_year: Number(formValues.targetYear || 2027),
    include_modern: Boolean(formValues.includeModern),
    lang,
  };

  const endpoint = `${API_BASE_URL}/api/tojeong/fortune`;
  const res = await fetch(endpoint, {
    method: 'POST',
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
    const wd = (WEEKDAYS[lang] || WEEKDAYS.ko)[dt.getUTCDay()];
    const mWeek = Math.ceil(d / 7);
    const startY = new Date(Date.UTC(y, 0, 1));
    const doy = Math.floor((dt.getTime() - startY.getTime()) / 86400000) + 1;
    const yWeek = Math.ceil((doy + startY.getUTCDay()) / 7);
    calMain = `${wd} · ${mo}월 ${mWeek}째 주 (W${yWeek})`;
    const lunarTag = lunarDateStr
      ? ` · ${isLeap ? 'Lunar Leap' : 'Lunar'} ${lunarDateStr}`
      : '';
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
      title: `${m}월`,
      summary: mm || (showRm ? rm : ''),
      detail: mm && showRm ? rm : undefined,
    });
  }

  return {
    summary: {
      gwaeParts: `상괘 ${raw.sang ?? '-'} · 중괘 ${raw.jung ?? '-'} · 하괘 ${raw.ha ?? '-'}`,
      gwaeCode: codeStr ? `${codeStr}괘` : '---',
      cacheBadge: modern?.ok
        ? modern.cached
          ? '현대어 풀이 · 캐시'
          : `현대어 풀이 · ${modern.provider || 'AI'}`
        : '결정론 원문',
      birthZodiac: buildZodiacDisplay(birthAnimal, '내 띠', lang),
      gwaeZodiac: buildZodiacDisplay(gwaeAnimal, '괘·연도', lang),
      calendarInfo: { main: calMain, sub: calSub },
      weatherInfo: { main: '-', sub: '' },
      events: [{ main: '-', sub: '' }],
    },
    detail: {
      modernSummary: hasModern ? modern.summary : '',
      rawChongun: (showOriginal || !hasModern) && raw.chongun ? raw.chongun : '',
      months,
      disclaimer:
        data?.disclaimer ||
        '전통 세시풍속 기반 참고용 운세 데이터 및 풀이이며 미래를 보장하지 않습니다.',
    },
  };
}