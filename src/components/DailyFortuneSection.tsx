import React, { useMemo } from 'react';
import type { DailyFortuneResult } from '../utils/dailyFortuneApi';
import type { MonthlyFortuneItem } from './FortuneDetail';
import {
  computeCompositeDailyScore,
  type WeatherScoreInput,
} from '../utils/compositeDailyScore';

interface DailyFortuneSectionProps {
  data: DailyFortuneResult | null;
  isLoading: boolean;
  errorMsg: string;
  monthlyFortunes?: MonthlyFortuneItem[];
  weatherInput?: WeatherScoreInput;
  usMarketChangePct?: number;
}

interface FortuneCardItem {
  key: string;
  title: string;
  text: string;
  primary?: boolean;
}

const FIELD_LABELS: Record<string, string> = {
  title: '오늘의 한마디',
  headline: '오늘의 한마디',
  summary: '오늘의 상세 풀이',
  overview: '오늘의 상세 풀이',
  reading: '오늘의 상세 풀이',
  body: '오늘의 상세 풀이',
  text: '오늘의 상세 풀이',
  description: '오늘의 상세 풀이',
  advice: '오늘의 행동 조언',
  tip: '오늘의 행동 조언',
  caution: '오늘의 주의점',
  warning: '오늘의 주의점',
  relationsMoney: '대인·재물 흐름',
  love: '대인·애정운',
  relationship: '대인·애정운',
  money: '재물·금전운',
  wealth: '재물·금전운',
  work: '학업·업무운',
  career: '학업·업무운',
  health: '건강운',
};

const EXTRA_CARD_KEYS = [
  'summary',
  'overview',
  'reading',
  'body',
  'text',
  'description',
  'advice',
  'tip',
  'caution',
  'warning',
  'relationsMoney',
  'love',
  'relationship',
  'money',
  'wealth',
  'work',
  'career',
  'health',
];

const SIPSIN_KO_MAP: Record<string, string> = {
  BIGYEON: '비견',
  GEOBJAE: '겁재',
  SIKSIN: '식신',
  SANGGWAN: '상관',
  PYEONJAE: '편재',
  JEONGJAE: '정재',
  PYEONGWAN: '편관',
  JEONGGWAN: '정관',
  PYEONIN: '편인',
  JEONGIN: '정인',
};

const UNSEONG_KO_MAP: Record<string, string> = {
  JANGSAENG: '장생',
  MOKYOK: '목욕',
  GWANDAE: '관대',
  GEONROK: '건록',
  JEWANG: '제왕',
  SOE: '쇠',
  BYEONG: '병',
  SA: '사',
  MYO: '묘',
  JEOL: '절',
  TAE: '태',
  YANG: '양',
};

interface LuckyColorTheme {
  ko: string;
  washMain: string;
  washSub: string;
  bgNumberColor: string;
}

const LUCKY_COLOR_THEME_MAP: Record<string, LuckyColorTheme> = {
  navy: {
    ko: '남색',
    washMain: 'rgba(30, 58, 138, 0.16)',
    washSub: 'rgba(30, 64, 175, 0.08)',
    bgNumberColor: 'rgba(30, 58, 138, 0.08)',
  },
  jade: {
    ko: '옥색',
    washMain: 'rgba(15, 118, 110, 0.16)',
    washSub: 'rgba(20, 184, 166, 0.08)',
    bgNumberColor: 'rgba(15, 118, 110, 0.09)',
  },
  amber: {
    ko: '호박색',
    washMain: 'rgba(180, 83, 9, 0.16)',
    washSub: 'rgba(245, 158, 11, 0.09)',
    bgNumberColor: 'rgba(180, 83, 9, 0.08)',
  },
  ivory: {
    ko: '상아색',
    washMain: 'rgba(168, 162, 158, 0.22)',
    washSub: 'rgba(214, 211, 209, 0.12)',
    bgNumberColor: 'rgba(120, 113, 108, 0.09)',
  },
  indigo: {
    ko: '쪽빛',
    washMain: 'rgba(55, 48, 163, 0.16)',
    washSub: 'rgba(99, 102, 241, 0.08)',
    bgNumberColor: 'rgba(55, 48, 163, 0.08)',
  },
  crimson: {
    ko: '진홍색',
    washMain: 'rgba(190, 18, 60, 0.16)',
    washSub: 'rgba(244, 63, 94, 0.08)',
    bgNumberColor: 'rgba(190, 18, 60, 0.08)',
  },
  slate: {
    ko: '회청색',
    washMain: 'rgba(51, 65, 85, 0.16)',
    washSub: 'rgba(100, 116, 139, 0.08)',
    bgNumberColor: 'rgba(51, 65, 85, 0.08)',
  },
  gold: {
    ko: '금색',
    washMain: 'rgba(202, 138, 4, 0.17)',
    washSub: 'rgba(250, 204, 21, 0.09)',
    bgNumberColor: 'rgba(180, 83, 9, 0.08)',
  },
  blue: {
    ko: '파란색',
    washMain: 'rgba(29, 78, 216, 0.16)',
    washSub: 'rgba(59, 130, 246, 0.08)',
    bgNumberColor: 'rgba(29, 78, 216, 0.08)',
  },
  red: {
    ko: '붉은색',
    washMain: 'rgba(185, 28, 28, 0.16)',
    washSub: 'rgba(239, 68, 68, 0.08)',
    bgNumberColor: 'rgba(185, 28, 28, 0.08)',
  },
  green: {
    ko: '초록색',
    washMain: 'rgba(21, 128, 61, 0.16)',
    washSub: 'rgba(34, 197, 94, 0.08)',
    bgNumberColor: 'rgba(21, 128, 61, 0.08)',
  },
  purple: {
    ko: '보라색',
    washMain: 'rgba(109, 40, 217, 0.16)',
    washSub: 'rgba(168, 85, 247, 0.08)',
    bgNumberColor: 'rgba(109, 40, 217, 0.08)',
  },
  orange: {
    ko: '주황색',
    washMain: 'rgba(194, 65, 12, 0.16)',
    washSub: 'rgba(249, 115, 22, 0.08)',
    bgNumberColor: 'rgba(194, 65, 12, 0.08)',
  },
  teal: {
    ko: '청록색',
    washMain: 'rgba(15, 118, 110, 0.16)',
    washSub: 'rgba(45, 212, 191, 0.08)',
    bgNumberColor: 'rgba(15, 118, 110, 0.09)',
  },
  brown: {
    ko: '갈색',
    washMain: 'rgba(124, 45, 18, 0.16)',
    washSub: 'rgba(180, 83, 9, 0.08)',
    bgNumberColor: 'rgba(124, 45, 18, 0.08)',
  },
};

const SIPSIN_RELATION_MAP: Record<string, string> = {
  BIGYEON: '동료·지인과 대등한 선을 유지하며 자존심 싸움이나 힘겨루기를 피하세요',
  GEOBJAE: '타인의 말이나 태도에 민감해지기 쉬운 날이니 즉각적인 반박보다 한 템포 멈춤이 필요합니다',
  SIKSIN: '부드러운 표현과 자연스러운 호응이 통하는 날로 가벼운 교류와 협업에 무난합니다',
  SANGGWAN: '직설적인 화법이 날카롭게 들릴 수 있으니 지적보다 질문 형태로 말을 다듬어 보세요',
  PYEONJAE: '외부 모임이나 사람들과의 접점이 넓어지나 약속의 범위와 조건을 모호하게 두지 마세요',
  JEONGJAE: '신용과 약속 이행이 관계의 중심이 되며, 묵직하고 진중한 태도가 신뢰를 쌓습니다',
  PYEONGWAN: '역할 압박이나 긴장감이 높아질 수 있으니 감정 소모 대신 원칙과 선을 분명히 하세요',
  JEONGGWAN: '예의와 질서를 지킬 때 주변의 인정을 받기 좋으며 공적인 관계에서 안정감이 생깁니다',
  PYEONIN: '생각이 깊어져 홀로 있고 싶어질 수 있으나 오해가 쌓이지 않게 최소한의 소통은 이어가세요',
  JEONGIN: '조언과 배움을 받아들이는 태도가 유리하며 윗사람·멘토와의 대화가 실마리를 줍니다',
};

const SIPSIN_MONEY_MAP: Record<string, string> = {
  BIGYEON: '공동 투자나 금전 보증은 피하고 각자 몫의 비용을 명확히 구분해 관리하세요',
  GEOBJAE: '비교 심리로 인한 충동 지출이 생기기 쉬우니 결제 전 꼭 필요한 항목인지 한 번 더 걸러내세요',
  SIKSIN: '먹거리·생활 편의 등 소소한 지출이 늘 수 있으나 무리한 금액만 아니면 흐름이 나쁘지 않습니다',
  SANGGWAN: '아이디어·콘텐츠·변동성 수익은 시도해 볼 만하나 확정되지 않은 수입을 미리 당겨 쓰지 마세요',
  PYEONJAE: '자금의 드나듦과 거래 건수가 늘어날 수 있으니 입출금 내역과 정산 시점을 꼼꼼히 기록하세요',
  JEONGJAE: '계획 예산과 고정비 점검, 실속 위주의 관리에 가장 잘 맞는 안정적 재물 흐름입니다',
  PYEONGWAN: '불확실한 수익 기대나 위험 자산 비중 확대는 자제하고 현금 흐름을 지키는 데 집중하세요',
  JEONGGWAN: '규칙과 계약 조건에 따른 정당한 대가·급여·정산 흐름을 차분히 챙기는 것이 유리합니다',
  PYEONIN: '익숙하지 않은 투자 권유나 복잡한 금전 제안은 미루고 검증된 기준만 따르세요',
  JEONGIN: '학습·자료·기반 마련을 위한 지출은 의미가 있으나 겉치레성 소비는 줄이는 편이 좋습니다',
};

const UNSEONG_DETAIL_MAP: Record<string, { relTip: string; moneyTip: string }> = {
  JANGSAENG: {
    relTip: '새롭게 트이는 인연과 대화를 가볍게 시작하기 좋습니다.',
    moneyTip: '작은 씨앗을 심듯 소액·소규모부터 차근히 굴려 보세요.',
  },
  MOKYOK: {
    relTip: '분위기나 감정에 휩쓸려 약속이나 친분을 성급히 단정 짓지 마세요.',
    moneyTip: '기분 따라 돈이 새기 쉬우니 충동 결제를 잠시 보류하세요.',
  },
  GWANDAE: {
    relTip: '대외적 역할과 체면이 살아나니 자리 잡는 흐름에 맞춰 말과 행동을 정돈하세요.',
    moneyTip: '업무·활동 비용을 정리하고 실무 기준을 세우기에 알맞습니다.',
  },
  GEONROK: {
    relTip: '주도권이 생기는 만큼 상대를 누르기보다 기준을 명확히 제시하며 조율하세요.',
    moneyTip: '본인이 감당할 수 있는 범위 안에서 주도적으로 수익·실무를 챙기세요.',
  },
  JEWANG: {
    relTip: '에너지가 강하게 몰리는 날이니 독단이나 고집으로 주변을 피곤하게 하지 마세요.',
    moneyTip: '기세가 강할수록 과욕과 무리한 베팅을 경계하며 균형을 잡으세요.',
  },
  SOE: {
    relTip: '한발 물러서서 듣는 자세가 관계의 피로를 줄여 줍니다.',
    moneyTip: '새로운 지출을 늘리기보다 기존 거래와 미수·정산을 마무리하세요.',
  },
  BYEONG: {
    relTip: '컨디션 저하가 말실수로 이어질 수 있으니 무리한 모임은 줄이세요.',
    moneyTip: '피곤할 때 내리는 금전 판단은 실수가 잦으니 중요한 결정은 미루세요.',
  },
  SA: {
    relTip: '정리할 관계와 덜어낼 약속을 차분히 구분하기 좋은 국면입니다.',
    moneyTip: '불필요한 지출 항목과 새는 비용을 끊어 내는 정리가 필요합니다.',
  },
  MYO: {
    relTip: '겉으로 벌리기보다 가까운 사람과의 내실을 다지는 편이 어울립니다.',
    moneyTip: '자금을 바깥으로 쓰기보다 안으로 거두어 점검·보관하는 데 집중하세요.',
  },
  JEOL: {
    relTip: '변화의 경계선에 있으므로 섣부른 다툼이나 단절 선언은 삼가세요.',
    moneyTip: '방향이 바뀌는 시점에는 큰돈이 오가는 계약을 서두르지 마세요.',
  },
  TAE: {
    relTip: '구상과 탐색 단계이니 상대의 의도와 맥락을 조용히 살피며 호흡을 맞추세요.',
    moneyTip: '당장 큰 수익을 내기보다 조건을 살피며 밑그림을 그리는 시기로 보세요.',
  },
  YANG: {
    relTip: '기운을 기르는 단계이므로 관계를 서두르지 말고 잔잔한 흐름을 유지하세요.',
    moneyTip: '큰 변동 없이 현상 유지와 기본기 관리에 힘을 싣는 것이 좋습니다.',
  },
};

function resolveSipsinKo(code?: string, label?: string): string {
  const c = String(code || '').trim().toUpperCase();
  if (c && SIPSIN_KO_MAP[c]) return SIPSIN_KO_MAP[c];
  const l = String(label || '').trim();
  const lUpper = l.toUpperCase();
  if (lUpper && SIPSIN_KO_MAP[lUpper]) return SIPSIN_KO_MAP[lUpper];
  return l || c || '십신';
}

function resolveUnseongKo(code?: string, label?: string): string {
  const c = String(code || '').trim().toUpperCase();
  if (c && UNSEONG_KO_MAP[c]) return UNSEONG_KO_MAP[c];
  const l = String(label || '').trim();
  const lUpper = l.toUpperCase();
  if (lUpper && UNSEONG_KO_MAP[lUpper]) return UNSEONG_KO_MAP[lUpper];
  return l || c || '12운성';
}

function resolveLuckyColorTheme(colorKey?: string): LuckyColorTheme {
  if (!colorKey) {
    return LUCKY_COLOR_THEME_MAP.navy;
  }
  const normalized = colorKey.trim().toLowerCase();
  if (LUCKY_COLOR_THEME_MAP[normalized]) {
    return LUCKY_COLOR_THEME_MAP[normalized];
  }
  for (const [k, theme] of Object.entries(LUCKY_COLOR_THEME_MAP)) {
    if (normalized.includes(k)) {
      return theme;
    }
  }
  return {
    ko: colorKey.trim(),
    washMain: 'rgba(30, 58, 138, 0.14)',
    washSub: 'rgba(30, 64, 175, 0.07)',
    bgNumberColor: 'rgba(30, 58, 138, 0.08)',
  };
}

function toSingleDigitLuckyNumber(num: unknown): number | null {
  if (typeof num !== 'number' || Number.isNaN(num)) return null;
  const absInt = Math.abs(Math.trunc(num));
  if (absInt === 0) return 9;
  return ((absInt - 1) % 9) + 1;
}

function extractMonthFromDateStr(dateStr?: string): number {
  if (dateStr) {
    const match = dateStr.match(/^\d{4}-(\d{2})-\d{2}$/);
    if (match) {
      const m = Number(match[1]);
      if (m >= 1 && m <= 12) return m;
    }
  }
  return new Date().getMonth() + 1;
}

function formatLeafValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => formatLeafValue(item))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => {
        const formatted = formatLeafValue(v);
        if (!formatted) return '';
        const label = FIELD_LABELS[k] || k;
        return `${label}: ${formatted}`;
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function buildRelationsMoneyText(
  sipsinCode: string,
  sipsinLabel: string,
  unseongCode: string,
  unseongLabel: string
): string {
  const relBase =
    SIPSIN_RELATION_MAP[sipsinCode] ||
    `'${sipsinLabel}' 기운에 맞춰 상대와의 거리를 차분히 조율하세요`;
  const moneyBase =
    SIPSIN_MONEY_MAP[sipsinCode] ||
    '계획된 예산과 실속 위주로 재물을 관리하세요';
  const unseongTip = UNSEONG_DETAIL_MAP[unseongCode] || {
    relTip: `'${unseongLabel}' 흐름에 맞춰 무리하지 마세요.`,
    moneyTip: `'${unseongLabel}' 단계에 맞춰 지출과 계약을 신중히 보세요.`,
  };

  return `• 대인(${sipsinLabel}): ${relBase}. ${unseongTip.relTip}\n• 재물(${unseongLabel}): ${moneyBase}. ${unseongTip.moneyTip}`;
}

function buildTheoryFallbackCards(
  data: DailyFortuneResult,
  compositeScore: number,
  monthUsed: number,
  monthlyFortunes?: MonthlyFortuneItem[]
): FortuneCardItem[] {
  const sipsinCode = String(data.factors?.sipsin?.code || '').toUpperCase();
  const unseongCode = String(data.factors?.unseong?.code || '').toUpperCase();
  const sipsinLabel = resolveSipsinKo(data.factors?.sipsin?.code, data.factors?.sipsin?.label);
  const unseongLabel = resolveUnseongKo(data.factors?.unseong?.code, data.factors?.unseong?.label);
  const birthGanji = data.ganji?.birthDayGanji || '일주';
  const todayGanji = data.ganji?.todayGanji || '오늘 일진';
  const monthItem = monthlyFortunes?.find((m) => m.month === monthUsed);
  const monthSummary = monthItem?.summary
    ? ` ${monthUsed}월 토정비결 흐름상 ${monthItem.summary}`
    : '';

  return [
    {
      key: 'theory_detail',
      title: '오늘의 상세 풀이',
      primary: true,
      text: `${birthGanji} 일주 기준 오늘(${todayGanji})은 '${sipsinLabel}'과 '${unseongLabel}'이 맞물린 복합 ${compositeScore}점 흐름입니다.${monthSummary}`,
    },
    {
      key: 'theory_advice',
      title: '오늘의 행동 조언',
      text: `'${unseongLabel}' 단계와 '${sipsinLabel}' 기운을 감안해 오늘 처리할 일의 우선순위를 명확히 세우고, 서두르기보다 흐름을 조율하며 실행해 보세요.`,
    },
    {
      key: 'theory_caution',
      title: '오늘의 주의점',
      text: `'${sipsinLabel}'과 '${unseongLabel}'이 교차할 때는 감정적인 반응이나 성급한 확장을 피하고, 약속과 일정의 세부 사항을 한 번 더 점검하는 편이 안전합니다.`,
    },
    {
      key: 'theory_relations_money',
      title: '대인·재물 흐름',
      text: buildRelationsMoneyText(sipsinCode, sipsinLabel, unseongCode, unseongLabel),
    },
  ];
}

function buildFlexibleCards(
  data: DailyFortuneResult,
  compositeScore: number,
  monthUsed: number,
  monthlyFortunes?: MonthlyFortuneItem[]
): FortuneCardItem[] {
  const cards: FortuneCardItem[] = [];
  const seen = new Set<string>();

  const pushCard = (key: string, rawVal: unknown, primary = false) => {
    const text = formatLeafValue(rawVal);
    if (!text) return;
    const title = FIELD_LABELS[key] || key;
    const dedup = `${title}::${text}`;
    if (seen.has(dedup)) return;
    seen.add(dedup);
    cards.push({ key, title, text, primary });
  };

  const content = data?.content;
  if (typeof content === 'string') {
    pushCard('summary', content, true);
  } else if (Array.isArray(content)) {
    content.forEach((item, idx) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const obj = item as Record<string, unknown>;
        const title = String(obj.title || obj.label || obj.category || `항목 ${idx + 1}`);
        const text = formatLeafValue(
          obj.text ?? obj.summary ?? obj.description ?? obj.content ?? obj.value ?? obj
        );
        if (text) {
          cards.push({ key: `arr_${idx}`, title, text, primary: idx === 0 });
        }
      } else {
        pushCard(`item_${idx + 1}`, item, idx === 0);
      }
    });
  } else if (content && typeof content === 'object') {
    Object.entries(content as Record<string, unknown>).forEach(([key, val], idx) => {
      const isPrimary = idx === 0 || key === 'summary' || key === 'title';
      pushCard(key, val, isPrimary);
    });
  }

  for (const fieldKey of EXTRA_CARD_KEYS) {
    if (fieldKey in data) {
      pushCard(fieldKey, data[fieldKey], cards.length === 0 && fieldKey === 'summary');
    }
  }

  if (cards.length === 0) {
    return buildTheoryFallbackCards(data, compositeScore, monthUsed, monthlyFortunes);
  }

  return cards;
}

export const DailyFortuneSection: React.FC<DailyFortuneSectionProps> = ({
  data,
  isLoading,
  errorMsg,
  monthlyFortunes,
  weatherInput,
  usMarketChangePct,
}) => {
  const targetMonth = extractMonthFromDateStr(data?.date);

  const composite = useMemo(() => {
    if (!data) return null;
    const baseScore = typeof data.score === 'number' ? data.score : 70;
    return computeCompositeDailyScore({
      baseSipsinUnseongScore: baseScore,
      targetMonth,
      monthlyFortunes,
      weather: weatherInput,
      usMarketChangePct,
    });
  }, [data, targetMonth, monthlyFortunes, weatherInput, usMarketChangePct]);

  const sipsinKo = useMemo(
    () => resolveSipsinKo(data?.factors?.sipsin?.code, data?.factors?.sipsin?.label),
    [data?.factors?.sipsin?.code, data?.factors?.sipsin?.label]
  );

  const unseongKo = useMemo(
    () => resolveUnseongKo(data?.factors?.unseong?.code, data?.factors?.unseong?.label),
    [data?.factors?.unseong?.code, data?.factors?.unseong?.label]
  );

  const luckyColorTheme = useMemo(
    () => resolveLuckyColorTheme(data?.luckyColorKey),
    [data?.luckyColorKey]
  );

  const singleDigitLuckyNumber = useMemo(
    () => toSingleDigitLuckyNumber(data?.luckyNumber),
    [data?.luckyNumber]
  );

  const review = useMemo(() => {
    if (!data || !composite) return null;
    const contentObj =
      data.content && typeof data.content === 'object' && !Array.isArray(data.content)
        ? (data.content as Record<string, unknown>)
        : null;

    const titleFromData = contentObj?.title ? String(contentObj.title).trim() : '';
    const summaryFromData = contentObj?.summary ? String(contentObj.summary).trim() : '';

    const grade = titleFromData || `${sipsinKo} · ${unseongKo}`;
    const score = composite.finalScore;

    if (summaryFromData) {
      return {
        grade,
        score,
        comment: `${score}점 기준 · ${summaryFromData}`,
      };
    }

    const levelComment =
      score >= 80
        ? '기운과 여건이 비교적 순조롭게 맞물리는 흐름입니다.'
        : score >= 65
        ? '흐름과 균형을 맞추며 실속을 챙기기 좋은 구간입니다.'
        : '무리를 줄이고 호흡을 고르며 신중히 움직이는 것이 유리한 구간입니다.';

    return {
      grade,
      score,
      comment: `${score}점 기준 · ${levelComment}`,
    };
  }, [data, composite, sipsinKo, unseongKo]);

  const cards = useMemo(() => {
    if (!data || !composite) return [];
    return buildFlexibleCards(data, composite.finalScore, composite.monthUsed, monthlyFortunes);
  }, [data, composite, monthlyFortunes]);

  const panelStyle = useMemo(
    () =>
      ({
        '--lucky-wash-main': luckyColorTheme.washMain,
        '--lucky-wash-sub': luckyColorTheme.washSub,
        '--lucky-bg-number-color': luckyColorTheme.bgNumberColor,
      }) as React.CSSProperties,
    [luckyColorTheme]
  );

  return (
    <section className="panel daily-fortune-panel" style={panelStyle}>
      {data && singleDigitLuckyNumber !== null && (
        <span className="daily-lucky-bg-number" aria-hidden="true">
          {singleDigitLuckyNumber}
        </span>
      )}

      <div className="daily-fortune-header">
        <div>
          <h3>오늘의 운세</h3>
          {data?.date && (
            <p className="daily-fortune-date">
              기준일: {data.date}
              {data.ganji?.todayGanji ? ` · 오늘 일진 ${data.ganji.todayGanji}` : ''}
              {data.ganji?.birthDayGanji ? ` · 일주 ${data.ganji.birthDayGanji}` : ''}
            </p>
          )}
        </div>
      </div>

      {isLoading && !data && (
        <div className="status-panel">오늘의 운세를 불러오는 중...</div>
      )}
      {errorMsg && <div className="status-panel error">{errorMsg}</div>}

      {data && review && composite && (
        <div className="daily-fortune-body">
          <div className="daily-fortune-review">
            <div className="daily-fortune-review-top">
              <span className="daily-review-grade">오늘의 평 · {review.grade}</span>
              <span className="daily-review-score">{review.score}점</span>
            </div>
            <p className="daily-fortune-review-text">{review.comment}</p>
            <p className="daily-weight-caption">
              명리 80%({composite.parts.sipsinUnseong.raw}점) · 토정월운 10%(
              {composite.parts.monthlyTojeong.raw}점) · 날씨 6%(
              {composite.parts.weather.raw}점) · 미증시 4%({composite.parts.usMarket.raw}점)
            </p>
          </div>

          <div className="daily-fortune-badges">
            {(data.factors?.sipsin?.code || data.factors?.sipsin?.label) && (
              <span className="daily-badge">십신: {sipsinKo}</span>
            )}
            {(data.factors?.unseong?.code || data.factors?.unseong?.label) && (
              <span className="daily-badge">12운성: {unseongKo}</span>
            )}
            {data.luckyColorKey && (
              <span className="daily-badge">행운 색: {luckyColorTheme.ko}</span>
            )}
            {singleDigitLuckyNumber !== null && (
              <span className="daily-badge">
                행운 숫자: <strong>{singleDigitLuckyNumber}</strong>
              </span>
            )}
          </div>

          <div className="daily-fortune-grid">
            {cards.map((card) => (
              <div
                key={card.key}
                className={`daily-fortune-item-card${card.primary ? ' is-primary' : ''}`}
              >
                <div className="daily-fortune-item-title">{card.title}</div>
                <p className="daily-fortune-item-text" style={{ whiteSpace: 'pre-line' }}>
                  {card.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};