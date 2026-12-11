import React, { useMemo } from 'react';

import {
  computeCompositeDailyScore,
  type WeatherScoreInput,
} from '../utils/compositeDailyScore';
import {
  extractDailyRelationshipAndWealth,
  type DailyFortuneResult,
} from '../utils/dailyFortuneApi';
import { normalizeLangCode } from '../utils/tojeongApi';

import type { MonthlyFortuneItem } from './FortuneDetail';
import type { LangCode } from './TojeongHeader';

interface DailyFortuneSectionProps {
  lang?: LangCode;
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

interface SectionStrings {
  sectionTitle: string;
  loading: string;
  baseDate: string;
  todayGanji: string;
  birthGanji: string;
  reviewPrefix: string;
  scoreUnit: string;
  scoreBasis: string;
  weightCaption: (
    sipsinRaw: number,
    monthRaw: number,
    weatherRaw: number,
    usRaw: number
  ) => string;
  sipsinBadge: string;
  unseongBadge: string;
  luckyColorBadge: string;
  luckyNumberBadge: string;
  itemFallbackTitle: (idx: number) => string;
  levelHigh: string;
  levelMid: string;
  levelLow: string;
  theoryDetailTitle: string;
  theoryAdviceTitle: string;
  theoryCautionTitle: string;
  theoryRelationshipTitle: string;
  theoryWealthTitle: string;
  theoryDetailText: (
    birthGanji: string,
    todayGanji: string,
    sipsinLabel: string,
    unseongLabel: string,
    score: number,
    monthSummary: string
  ) => string;
  theoryAdviceText: (sipsinLabel: string, unseongLabel: string) => string;
  theoryCautionText: (sipsinLabel: string, unseongLabel: string) => string;
  relationPrefix: string;
  moneyPrefix: string;
  defaultRelationTip: (unseongLabel: string) => string;
  defaultMoneyTip: (unseongLabel: string) => string;
}

const I18N: Record<LangCode, SectionStrings> = {
  ko: {
    sectionTitle: '오늘의 운세',
    loading: '오늘의 운세를 불러오는 중...',
    baseDate: '기준일',
    todayGanji: '오늘 일진',
    birthGanji: '일주',
    reviewPrefix: '오늘의 평',
    scoreUnit: '점',
    scoreBasis: '점 기준',
    weightCaption: (sipsinRaw, monthRaw, weatherRaw, usRaw) =>
      `명리 80%(${sipsinRaw}점) · 토정월운 10%(${monthRaw}점) · 날씨 6%(${weatherRaw}점) · 미증시 4%(${usRaw}점)`,
    sipsinBadge: '십신',
    unseongBadge: '12운성',
    luckyColorBadge: '행운 색',
    luckyNumberBadge: '행운 숫자',
    itemFallbackTitle: (idx) => `항목 ${idx + 1}`,
    levelHigh: '기운과 여건이 비교적 순조롭게 맞물리는 흐름입니다.',
    levelMid: '흐름과 균형을 맞추며 실속을 챙기기 좋은 구간입니다.',
    levelLow: '무리를 줄이고 호흡을 고르며 신중히 움직이는 것이 유리한 구간입니다.',
    theoryDetailTitle: '오늘의 상세 풀이',
    theoryAdviceTitle: '오늘의 행동 조언',
    theoryCautionTitle: '오늘의 주의점',
    theoryRelationshipTitle: '대인 관계',
    theoryWealthTitle: '재물 흐름',
    theoryDetailText: (birthGanji, todayGanji, sipsinLabel, unseongLabel, score, monthSummary) =>
      `${birthGanji} 일주 기준 오늘(${todayGanji})은 '${sipsinLabel}'과 '${unseongLabel}'이 맞물린 복합 ${score}점 흐름입니다.${monthSummary}`,
    theoryAdviceText: (sipsinLabel, unseongLabel) =>
      `'${unseongLabel}' 단계와 '${sipsinLabel}' 기운을 감안해 오늘 처리할 일의 우선순위를 명확히 세우고, 서두르기보다 흐름을 조율하며 실행해 보세요.`,
    theoryCautionText: (sipsinLabel, unseongLabel) =>
      `'${sipsinLabel}'과 '${unseongLabel}'이 교차할 때는 감정적인 반응이나 성급한 확장을 피하고, 약속과 일정의 세부 사항을 한 번 더 점검하는 편이 안전합니다.`,
    relationPrefix: '대인',
    moneyPrefix: '재물',
    defaultRelationTip: (unseongLabel) => `'${unseongLabel}' 흐름에 맞춰 무리하지 마세요.`,
    defaultMoneyTip: (unseongLabel) => `'${unseongLabel}' 단계에 맞춰 지출과 계약을 신중히 보세요.`,
  },
  en: {
    sectionTitle: "Today's Fortune",
    loading: "Loading today's fortune...",
    baseDate: 'Date',
    todayGanji: 'Today Pillar',
    birthGanji: 'Day Pillar',
    reviewPrefix: 'Daily Rating',
    scoreUnit: ' pts',
    scoreBasis: ' pts basis',
    weightCaption: (sipsinRaw, monthRaw, weatherRaw, usRaw) =>
      `Bazi/Saju 80% (${sipsinRaw}) · Monthly Tojeong 10% (${monthRaw}) · Weather 6% (${weatherRaw}) · US Market 4% (${usRaw})`,
    sipsinBadge: 'Ten God',
    unseongBadge: '12 Stage',
    luckyColorBadge: 'Lucky Color',
    luckyNumberBadge: 'Lucky Number',
    itemFallbackTitle: (idx) => `Item ${idx + 1}`,
    levelHigh: 'Energy and conditions align smoothly today.',
    levelMid: 'A balanced day to stay steady and focus on practical gains.',
    levelLow: 'Pace yourself, avoid overextending, and move carefully.',
    theoryDetailTitle: 'Detailed Reading',
    theoryAdviceTitle: 'Action Advice',
    theoryCautionTitle: 'Caution',
    theoryRelationshipTitle: 'Relationships',
    theoryWealthTitle: 'Wealth Flow',
    theoryDetailText: (birthGanji, todayGanji, sipsinLabel, unseongLabel, score, monthSummary) =>
      `For ${birthGanji} day pillar, today (${todayGanji}) scores ${score} with '${sipsinLabel}' and '${unseongLabel}'.${monthSummary}`,
    theoryAdviceText: (sipsinLabel, unseongLabel) =>
      `With '${unseongLabel}' and '${sipsinLabel}', clarify your top priorities and pace your execution steadily.`,
    theoryCautionText: (sipsinLabel, unseongLabel) =>
      `Where '${sipsinLabel}' and '${unseongLabel}' meet, avoid emotional reactions or rushed expansion and double-check commitments.`,
    relationPrefix: 'Relationships',
    moneyPrefix: 'Wealth',
    defaultRelationTip: (unseongLabel) => `Keep pace with '${unseongLabel}' without forcing outcomes.`,
    defaultMoneyTip: (unseongLabel) => `Review spending and agreements carefully under '${unseongLabel}'.`,
  },
  zh: {
    sectionTitle: '今日运势',
    loading: '正在加载今日运势...',
    baseDate: '基准日',
    todayGanji: '今日干支',
    birthGanji: '日柱',
    reviewPrefix: '今日综合评定',
    scoreUnit: '分',
    scoreBasis: '分基准',
    weightCaption: (sipsinRaw, monthRaw, weatherRaw, usRaw) =>
      `命理 80%(${sipsinRaw}分) · 土亭月运 10%(${monthRaw}分) · 天气 6%(${weatherRaw}分) · 美股 4%(${usRaw}分)`,
    sipsinBadge: '十神',
    unseongBadge: '十二运星',
    luckyColorBadge: '幸运颜色',
    luckyNumberBadge: '幸运数字',
    itemFallbackTitle: (idx) => `项目 ${idx + 1}`,
    levelHigh: '整体气场与环境顺畅呼应，适合稳步推进。',
    levelMid: '节奏与平衡较为协调，适合务实积累。',
    levelLow: '宜放缓节奏、避免冒进，稳妥行事更有利。',
    theoryDetailTitle: '今日详批',
    theoryAdviceTitle: '行动建议',
    theoryCautionTitle: '注意事项',
    theoryRelationshipTitle: '人际关系',
    theoryWealthTitle: '财运流向',
    theoryDetailText: (birthGanji, todayGanji, sipsinLabel, unseongLabel, score, monthSummary) =>
      `以 ${birthGanji} 日柱来看，今日(${todayGanji})受“${sipsinLabel}”与“${unseongLabel}”交织影响，综合评分为 ${score} 分。${monthSummary}`,
    theoryAdviceText: (sipsinLabel, unseongLabel) =>
      `结合“${unseongLabel}”阶段与“${sipsinLabel}”气势，明确今日优先级，循序渐进地落实。`,
    theoryCautionText: (sipsinLabel, unseongLabel) =>
      `当“${sipsinLabel}”与“${unseongLabel}”相遇时，避免情绪化反应或盲目扩张，再次核对约定与细节。`,
    relationPrefix: '人际',
    moneyPrefix: '财运',
    defaultRelationTip: (unseongLabel) => `顺应“${unseongLabel}”节奏，不勉强推进。`,
    defaultMoneyTip: (unseongLabel) => `在“${unseongLabel}”阶段谨慎审视开支与契约。`,
  },
  ja: {
    sectionTitle: '今日の運勢',
    loading: '今日の運勢を読み込み中...',
    baseDate: '基準日',
    todayGanji: '本日の干支',
    birthGanji: '日柱',
    reviewPrefix: '今日の評価',
    scoreUnit: '点',
    scoreBasis: '点基準',
    weightCaption: (sipsinRaw, monthRaw, weatherRaw, usRaw) =>
      `命理 80%(${sipsinRaw}点) · 土亭月運 10%(${monthRaw}点) · 天気 6%(${weatherRaw}点) · 米国株 4%(${usRaw}点)`,
    sipsinBadge: '十神',
    unseongBadge: '十二運星',
    luckyColorBadge: 'ラッキーカラー',
    luckyNumberBadge: 'ラッキーナンバー',
    itemFallbackTitle: (idx) => `項目 ${idx + 1}`,
    levelHigh: '気配と状況が比較的スムーズに噛み合う流れです。',
    levelMid: 'バランスを取りながら着実に成果をまとめやすい流れです。',
    levelLow: '無理を控え、ペースを整えて慎重に行動するのがよい流れです。',
    theoryDetailTitle: '今日の詳細解説',
    theoryAdviceTitle: '行動アドバイス',
    theoryCautionTitle: '注意点',
    theoryRelationshipTitle: '対人関係',
    theoryWealthTitle: '金運の流れ',
    theoryDetailText: (birthGanji, todayGanji, sipsinLabel, unseongLabel, score, monthSummary) =>
      `${birthGanji} 日柱基準で本日(${todayGanji})は「${sipsinLabel}」と「${unseongLabel}」が重なる複合 ${score} 点の流れです。${monthSummary}`,
    theoryAdviceText: (sipsinLabel, unseongLabel) =>
      `「${unseongLabel}」の段階と「${sipsinLabel}」の気配を踏まえ、優先順位をはっきりさせて落ち着いて進めましょう。`,
    theoryCautionText: (sipsinLabel, unseongLabel) =>
      `「${sipsinLabel}」と「${unseongLabel}」が交差する時は感情的な反応や急な拡大を避け、約束や細部を再確認してください。`,
    relationPrefix: '対人',
    moneyPrefix: '金運',
    defaultRelationTip: (unseongLabel) => `「${unseongLabel}」の流れに合わせ無理をしないでください。`,
    defaultMoneyTip: (unseongLabel) => `「${unseongLabel}」の段階に合わせて支出や契約を慎重に見極めましょう。`,
  },
  es: {
    sectionTitle: 'Fortuna de Hoy',
    loading: 'Cargando la fortuna de hoy...',
    baseDate: 'Fecha',
    todayGanji: 'Pilar de Hoy',
    birthGanji: 'Pilar del Día',
    reviewPrefix: 'Evaluación de Hoy',
    scoreUnit: ' pts',
    scoreBasis: ' pts base',
    weightCaption: (sipsinRaw, monthRaw, weatherRaw, usRaw) =>
      `Bazi/Saju 80% (${sipsinRaw}) · Tojeong Mensual 10% (${monthRaw}) · Clima 6% (${weatherRaw}) · EE. UU. 4% (${usRaw})`,
    sipsinBadge: 'Diez Dioses',
    unseongBadge: '12 Etapas',
    luckyColorBadge: 'Color de Suerte',
    luckyNumberBadge: 'Número de Suerte',
    itemFallbackTitle: (idx) => `Elemento ${idx + 1}`,
    levelHigh: 'La energía y el entorno fluyen de forma favorable hoy.',
    levelMid: 'Buen momento para mantener el equilibrio y avanzar con criterio.',
    levelLow: 'Conviene moderar el ritmo, evitar excesos y actuar con cautela.',
    theoryDetailTitle: 'Lectura Detallada',
    theoryAdviceTitle: 'Consejo Práctico',
    theoryCautionTitle: 'Precaución',
    theoryRelationshipTitle: 'Relaciones',
    theoryWealthTitle: 'Flujo Financiero',
    theoryDetailText: (birthGanji, todayGanji, sipsinLabel, unseongLabel, score, monthSummary) =>
      `Para el pilar diario ${birthGanji}, hoy (${todayGanji}) marca ${score} puntos con '${sipsinLabel}' y '${unseongLabel}'.${monthSummary}`,
    theoryAdviceText: (sipsinLabel, unseongLabel) =>
      `Con '${unseongLabel}' y '${sipsinLabel}', define tus prioridades y avanza con constancia.`,
    theoryCautionText: (sipsinLabel, unseongLabel) =>
      `Donde confluyen '${sipsinLabel}' y '${unseongLabel}', evita reacciones impulsivas o expansiones apresuradas y revisa los detalles.`,
    relationPrefix: 'Relaciones',
    moneyPrefix: 'Finanzas',
    defaultRelationTip: (unseongLabel) => `Acompaña '${unseongLabel}' sin forzar resultados.`,
    defaultMoneyTip: (unseongLabel) => `Revisa gastos y acuerdos con calma bajo '${unseongLabel}'.`,
  },
};

const FIELD_LABELS: Record<string, Record<LangCode, string>> = {
  title: { ko: '오늘의 한마디', en: 'Headline', zh: '今日箴言', ja: '今日のひとこと', es: 'Titular' },
  headline: { ko: '오늘의 한마디', en: 'Headline', zh: '今日箴言', ja: '今日のひとこと', es: 'Titular' },
  summary: { ko: '오늘의 상세 풀이', en: 'Detailed Reading', zh: '今日详批', ja: '今日の詳細解説', es: 'Lectura Detallada' },
  overview: { ko: '오늘의 상세 풀이', en: 'Overview', zh: '今日概要', ja: '今日の概要', es: 'Resumen General' },
  reading: { ko: '오늘의 상세 풀이', en: 'Reading', zh: '今日解读', ja: '今日の解説', es: 'Lectura' },
  body: { ko: '오늘의 상세 풀이', en: 'Details', zh: '详细内容', ja: '詳細内容', es: 'Detalles' },
  text: { ko: '오늘의 상세 풀이', en: 'Details', zh: '解读内容', ja: '解説内容', es: 'Contenido' },
  description: { ko: '오늘의 상세 풀이', en: 'Description', zh: '说明', ja: '説明', es: 'Descripción' },
  advice: { ko: '오늘의 행동 조언', en: 'Action Advice', zh: '行动建议', ja: '行動アドバイス', es: 'Consejo Práctico' },
  tip: { ko: '오늘의 행동 조언', en: 'Tip', zh: '实用提示', ja: 'ヒント', es: 'Consejo' },
  caution: { ko: '오늘의 주의점', en: 'Caution', zh: '注意事项', ja: '注意点', es: 'Precaución' },
  warning: { ko: '오늘의 주의점', en: 'Warning', zh: '警示', ja: '警告', es: 'Advertencia' },
  relationship: { ko: '대인 관계', en: 'Relationships', zh: '人际关系', ja: '対人関係', es: 'Relaciones' },
  love: { ko: '대인·애정운', en: 'Relationships & Love', zh: '人际与感情', ja: '対人・恋愛運', es: 'Relaciones y Amor' },
  wealth: { ko: '재물 흐름', en: 'Wealth Flow', zh: '财运流向', ja: '金運の流れ', es: 'Flujo Financiero' },
  money: { ko: '재물·금전운', en: 'Wealth & Money', zh: '财运', ja: '金運', es: 'Finanzas' },
  work: { ko: '학업·업무운', en: 'Study & Work', zh: '学业与工作', ja: '学業・仕事運', es: 'Estudio y Trabajo' },
  career: { ko: '학업·업무운', en: 'Career', zh: '事业运', ja: '仕事運', es: 'Carrera' },
  health: { ko: '건강운', en: 'Health', zh: '健康运', ja: '健康運', es: 'Salud' },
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
  'relationship',
  'love',
  'wealth',
  'money',
  'work',
  'career',
  'health',
];

const SIPSIN_MAP: Record<string, Record<LangCode, string>> = {
  BIGYEON: { ko: '비견', en: 'Companion', zh: '比肩', ja: '比肩', es: 'Compañero' },
  GEOBJAE: { ko: '겁재', en: 'Rival Wealth', zh: '劫财', ja: '劫財', es: 'Rival' },
  SIKSIN: { ko: '식신', en: 'Eating God', zh: '食神', ja: '食神', es: 'Ingenio' },
  SANGGWAN: { ko: '상관', en: 'Hurting Officer', zh: '伤官', ja: '傷官', es: 'Expresión' },
  PYEONJAE: { ko: '편재', en: 'Indirect Wealth', zh: '偏财', ja: '偏財', es: 'Riqueza Indirecta' },
  JEONGJAE: { ko: '정재', en: 'Direct Wealth', zh: '正财', ja: '正財', es: 'Riqueza Directa' },
  PYEONGWAN: { ko: '편관', en: 'Seven Killings', zh: '偏官', ja: '偏官', es: 'Autoridad Severa' },
  JEONGGWAN: { ko: '정관', en: 'Direct Officer', zh: '正官', ja: '正官', es: 'Autoridad Recta' },
  PYEONIN: { ko: '편인', en: 'Indirect Seal', zh: '偏印', ja: '偏印', es: 'Recurso Indirecto' },
  JEONGIN: { ko: '정인', en: 'Direct Seal', zh: '正印', ja: '正印', es: 'Recurso Directo' },
};

const UNSEONG_MAP: Record<string, Record<LangCode, string>> = {
  JANGSAENG: { ko: '장생', en: 'Birth', zh: '长生', ja: '長生', es: 'Nacimiento' },
  MOKYOK: { ko: '목욕', en: 'Bath', zh: '沐浴', ja: '沐浴', es: 'Purificación' },
  GWANDAE: { ko: '관대', en: 'Crown', zh: '冠带', ja: '冠帯', es: 'Madurez Inicial' },
  GEONROK: { ko: '건록', en: 'Establishment', zh: '建禄', ja: '建禄', es: 'Crecimiento Pleno' },
  JEWANG: { ko: '제왕', en: 'Peak', zh: '帝旺', ja: '帝旺', es: 'Apogeo' },
  SOE: { ko: '쇠', en: 'Decline', zh: '衰', ja: '衰', es: 'Declive' },
  BYEONG: { ko: '병', en: 'Sickness', zh: '病', ja: '病', es: 'Fragilidad' },
  SA: { ko: '사', en: 'Termination', zh: '死', ja: '死', es: 'Cierre' },
  MYO: { ko: '묘', en: 'Tomb', zh: '墓', ja: '墓', es: 'Resguardo' },
  JEOL: { ko: '절', en: 'Extinction', zh: '绝', ja: '絶', es: 'Transición' },
  TAE: { ko: '태', en: 'Conception', zh: '胎', ja: '胎', es: 'Gestación' },
  YANG: { ko: '양', en: 'Nourishment', zh: '养', ja: '養', es: 'Nutrición' },
};

interface LuckyColorTheme {
  labels: Record<LangCode, string>;
  washMain: string;
  washSub: string;
  bgNumberColor: string;
}

const LUCKY_COLOR_THEME_MAP: Record<string, LuckyColorTheme> = {
  navy: {
    labels: { ko: '남색', en: 'Navy', zh: '藏青色', ja: '紺色', es: 'Azul Marino' },
    washMain: 'rgba(30, 58, 138, 0.16)',
    washSub: 'rgba(30, 64, 175, 0.08)',
    bgNumberColor: 'rgba(30, 58, 138, 0.08)',
  },
  jade: {
    labels: { ko: '옥색', en: 'Jade', zh: '玉色', ja: '翡翠色', es: 'Jade' },
    washMain: 'rgba(15, 118, 110, 0.16)',
    washSub: 'rgba(20, 184, 166, 0.08)',
    bgNumberColor: 'rgba(15, 118, 110, 0.09)',
  },
  amber: {
    labels: { ko: '호박색', en: 'Amber', zh: '琥珀色', ja: '琥珀色', es: 'Ámbar' },
    washMain: 'rgba(180, 83, 9, 0.16)',
    washSub: 'rgba(245, 158, 11, 0.09)',
    bgNumberColor: 'rgba(180, 83, 9, 0.08)',
  },
  ivory: {
    labels: { ko: '상아색', en: 'Ivory', zh: '象牙白', ja: 'アイボリー', es: 'Marfil' },
    washMain: 'rgba(168, 162, 158, 0.22)',
    washSub: 'rgba(214, 211, 209, 0.12)',
    bgNumberColor: 'rgba(120, 113, 108, 0.09)',
  },
  indigo: {
    labels: { ko: '쪽빛', en: 'Indigo', zh: '靛蓝色', ja: '藍色', es: 'Índigo' },
    washMain: 'rgba(55, 48, 163, 0.16)',
    washSub: 'rgba(99, 102, 241, 0.08)',
    bgNumberColor: 'rgba(55, 48, 163, 0.08)',
  },
  crimson: {
    labels: { ko: '진홍색', en: 'Crimson', zh: '深红色', ja: '深紅色', es: 'Carmesí' },
    washMain: 'rgba(190, 18, 60, 0.16)',
    washSub: 'rgba(244, 63, 94, 0.08)',
    bgNumberColor: 'rgba(190, 18, 60, 0.08)',
  },
  slate: {
    labels: { ko: '회청색', en: 'Slate', zh: '石板蓝灰', ja: 'スレート', es: 'Pizarra' },
    washMain: 'rgba(51, 65, 85, 0.16)',
    washSub: 'rgba(100, 116, 139, 0.08)',
    bgNumberColor: 'rgba(51, 65, 85, 0.08)',
  },
  gold: {
    labels: { ko: '금색', en: 'Gold', zh: '金色', ja: '金色', es: 'Dorado' },
    washMain: 'rgba(202, 138, 4, 0.17)',
    washSub: 'rgba(250, 204, 21, 0.09)',
    bgNumberColor: 'rgba(180, 83, 9, 0.08)',
  },
  blue: {
    labels: { ko: '파란색', en: 'Blue', zh: '蓝色', ja: '青色', es: 'Azul' },
    washMain: 'rgba(29, 78, 216, 0.16)',
    washSub: 'rgba(59, 130, 246, 0.08)',
    bgNumberColor: 'rgba(29, 78, 216, 0.08)',
  },
  red: {
    labels: { ko: '붉은색', en: 'Red', zh: '红色', ja: '赤色', es: 'Rojo' },
    washMain: 'rgba(185, 28, 28, 0.16)',
    washSub: 'rgba(239, 68, 68, 0.08)',
    bgNumberColor: 'rgba(185, 28, 28, 0.08)',
  },
  green: {
    labels: { ko: '초록색', en: 'Green', zh: '绿色', ja: '緑色', es: 'Verde' },
    washMain: 'rgba(21, 128, 61, 0.16)',
    washSub: 'rgba(34, 197, 94, 0.08)',
    bgNumberColor: 'rgba(21, 128, 61, 0.08)',
  },
  purple: {
    labels: { ko: '보라색', en: 'Purple', zh: '紫色', ja: '紫色', es: 'Morado' },
    washMain: 'rgba(109, 40, 217, 0.16)',
    washSub: 'rgba(168, 85, 247, 0.08)',
    bgNumberColor: 'rgba(109, 40, 217, 0.08)',
  },
  orange: {
    labels: { ko: '주황색', en: 'Orange', zh: '橙色', ja: 'オレンジ', es: 'Naranja' },
    washMain: 'rgba(194, 65, 12, 0.16)',
    washSub: 'rgba(249, 115, 22, 0.08)',
    bgNumberColor: 'rgba(194, 65, 12, 0.08)',
  },
  teal: {
    labels: { ko: '청록색', en: 'Teal', zh: '青绿色', ja: 'ティール', es: 'Verde Azulado' },
    washMain: 'rgba(15, 118, 110, 0.16)',
    washSub: 'rgba(45, 212, 191, 0.08)',
    bgNumberColor: 'rgba(15, 118, 110, 0.09)',
  },
  brown: {
    labels: { ko: '갈색', en: 'Brown', zh: '棕色', ja: '茶色', es: 'Marrón' },
    washMain: 'rgba(124, 45, 18, 0.16)',
    washSub: 'rgba(180, 83, 9, 0.08)',
    bgNumberColor: 'rgba(124, 45, 18, 0.08)',
  },
};

const SIPSIN_RELATION_MAP: Record<string, Record<LangCode, string>> = {
  BIGYEON: {
    ko: '동료·지인과 대등한 선을 유지하며 자존심 싸움이나 힘겨루기를 피하세요',
    en: 'Keep equal footing with peers and avoid ego clashes or power struggles',
    zh: '与朋友和同事保持平等界限，避免意气之争或较劲',
    ja: '同僚や知人と対等な距離を保ち、プライドの衝突や力比べを避けましょう',
    es: 'Mantén un trato equilibrado con colegas y evita choques de ego o rivalidades',
  },
  GEOBJAE: {
    ko: '타인의 말이나 태도에 민감해지기 쉬운 날이니 즉각적인 반박보다 한 템포 멈춤이 필요합니다',
    en: 'Words and attitudes may feel sharp today; pause briefly before reacting',
    zh: '今天容易对他人的言语或态度敏感，回应前先停顿半拍',
    ja: '他人の言葉や態度に敏感になりやすい日なので、即答より一呼吸置くのがおすすめです',
    es: 'Hoy puedes percibir con más sensibilidad las palabras ajenas; haz una pausa antes de responder',
  },
  SIKSIN: {
    ko: '부드러운 표현과 자연스러운 호응이 통하는 날로 가벼운 교류와 협업에 무난합니다',
    en: 'Warm expression and natural rapport flow smoothly for light collaboration',
    zh: '温和表达与自然回应顺畅，适合轻松交流与协作',
    ja: '柔らかい表現や自然な共感が通りやすく、軽やかな交流や協力に向いています',
    es: 'La expresión amable y la receptividad fluyen bien para intercambios y colaboración',
  },
  SANGGWAN: {
    ko: '직설적인 화법이 날카롭게 들릴 수 있으니 지적보다 질문 형태로 말을 다듬어 보세요',
    en: 'Direct remarks can sound sharp; frame feedback as gentle questions',
    zh: '直言可能显得尖锐，建议把指责转化为温和的提问',
    ja: '率直な言葉がきつく響くことがあるため、指摘よりも質問の形で伝えてみましょう',
    es: 'Un tono muy directo puede sonar duro; formula tus observaciones como preguntas',
  },
  PYEONJAE: {
    ko: '외부 모임이나 사람들과의 접점이 넓어지나 약속의 범위와 조건을 모호하게 두지 마세요',
    en: 'Social contacts expand, but keep commitments and boundaries clear',
    zh: '外部聚会与人际接触增多，但约定范围与条件需明确',
    ja: '社外や人との接点が広がりますが、約束の範囲や条件はあいまいにしておかないでください',
    es: 'Aumentan los encuentros sociales, pero mantén claros los límites y acuerdos',
  },
  JEONGJAE: {
    ko: '신용과 약속 이행이 관계의 중심이 되며, 묵직하고 진중한 태도가 신뢰를 쌓습니다',
    en: 'Reliability and keeping promises anchor relationships and build trust',
    zh: '信用与守约成为关系核心，沉稳真诚的态度能积累信任',
    ja: '信用や約束の履行が関係の軸となり、落ち着いて誠実な姿勢が信頼につながります',
    es: 'La confianza y cumplir lo prometido sostienen los vínculos con serenidad',
  },
  PYEONGWAN: {
    ko: '역할 압박이나 긴장감이 높아질 수 있으니 감정 소모 대신 원칙과 선을 분명히 하세요',
    en: 'Role pressure may rise; set clear boundaries instead of draining emotions',
    zh: '责任压力与紧张感可能上升，与其消耗情绪不如明确原则与边界',
    ja: '役割のプレッシャーや緊張が高まりやすいので、感情を消耗せず原則と線をはっきりさせましょう',
    es: 'Puede aumentar la presión de rol; marca límites claros sin desgastarte emocionalmente',
  },
  JEONGGWAN: {
    ko: '예의와 질서를 지킬 때 주변의 인정을 받기 좋으며 공적인 관계에서 안정감이 생깁니다',
    en: 'Courtesy and structure earn recognition and bring stability in formal settings',
    zh: '注重礼节与秩序更容易获得认可，公务与正式关系更稳妥',
    ja: '礼儀や秩序を守ると周囲から認められやすく、公的な関係に安定感が生まれます',
    es: 'La cortesía y el orden favorecen el reconocimiento y la estabilidad formal',
  },
  PYEONIN: {
    ko: '생각이 깊어져 홀로 있고 싶어질 수 있으나 오해가 쌓이지 않게 최소한의 소통은 이어가세요',
    en: 'You may prefer solitude, so keep minimal communication to prevent misunderstandings',
    zh: '思虑加深、倾向独处，但应保持必要沟通以免产生误解',
    ja: '考えが深まり一人でいたくなりますが、誤解が積もらないよう最低限の連絡は続けましょう',
    es: 'Puedes preferir estar a solas, pero mantén un contacto mínimo para evitar malentendidos',
  },
  JEONGIN: {
    ko: '조언과 배움을 받아들이는 태도가 유리하며 윗사람·멘토와의 대화가 실마리를 줍니다',
    en: 'Being open to guidance helps; talking with mentors or seniors offers clues',
    zh: '乐于倾听建议与学习更有利，与长辈或前辈交流能带来启发',
    ja: '助言や学びを受け入れる姿勢が有利で、目上の人やメンターとの対話が糸口になります',
    es: 'Escuchar consejos y aprender resulta favorable; hablar con mentores aporta claridad',
  },
};

const SIPSIN_MONEY_MAP: Record<string, Record<LangCode, string>> = {
  BIGYEON: {
    ko: '공동 투자나 금전 보증은 피하고 각자 몫의 비용을 명확히 구분해 관리하세요',
    en: 'Avoid joint investments or guarantees; separate each person’s share clearly',
    zh: '避免共同投资或担保，明确划分各自承担的费用',
    ja: '共同投資や保証は避け、それぞれの負担分をはっきり分けて管理しましょう',
    es: 'Evita inversiones conjuntas o avales; separa con claridad lo que corresponde a cada parte',
  },
  GEOBJAE: {
    ko: '비교 심리로 인한 충동 지출이 생기기 쉬우니 결제 전 꼭 필요한 항목인지 한 번 더 걸러내세요',
    en: 'Comparison impulses can spark spending; filter out non-essentials before paying',
    zh: '攀比心理易引发冲动消费，付款前再次确认是否为必需项',
    ja: '比較心による衝動買いが起きやすいので、決済前に本当に必要か一度見直しましょう',
    es: 'La comparación puede llevar a gastos impulsivos; revisa si es necesario antes de pagar',
  },
  SIKSIN: {
    ko: '먹거리·생활 편의 등 소소한 지출이 늘 수 있으나 무리한 금액만 아니면 흐름이 나쁘지 않습니다',
    en: 'Small expenses on food or convenience may rise, but moderate spending stays fine',
    zh: '饮食与生活便利等小额支出可能增加，只要金额适中整体尚可',
    ja: '飲食や生活の便利さに関わる小さな出費が増えそうですが、無理のない範囲なら悪くありません',
    es: 'Pueden subir pequeños gastos cotidianos, pero sin excesos el ritmo sigue bien',
  },
  SANGGWAN: {
    ko: '아이디어·콘텐츠·변동성 수익은 시도해 볼 만하나 확정되지 않은 수입을 미리 당겨 쓰지 마세요',
    en: 'Creative or variable income is worth exploring, but do not spend unconfirmed gains early',
    zh: '创意、内容或波动型收益可适度尝试，但切勿提前透支未落定收入',
    ja: 'アイデアや変動性の高い収益は試す価値がありますが、未確定の収入を前借りして使わないでください',
    es: 'Vale la pena explorar ideas o ingresos variables, pero no adelantes dinero no confirmado',
  },
  PYEONJAE: {
    ko: '자금의 드나듦과 거래 건수가 늘어날 수 있으니 입출금 내역과 정산 시점을 꼼꼼히 기록하세요',
    en: 'Cash movement and transactions may pick up; track inflows, outflows, and settlement dates',
    zh: '资金往来与交易笔数可能增多，请细致记录收支明细与结算时间',
    ja: 'お金の出入りや取引件数が増えやすいので、入出金明細や精算時期を丁寧に記録しましょう',
    es: 'Aumentan los movimientos y operaciones; anota entradas, salidas y fechas de liquidación',
  },
  JEONGJAE: {
    ko: '계획 예산과 고정비 점검, 실속 위주의 관리에 가장 잘 맞는 안정적 재물 흐름입니다',
    en: 'Steady financial flow suited to budget checks, fixed costs, and practical value',
    zh: '适合核对预算、固定支出与务实理财的稳健财运',
    ja: '予算や固定費の見直し、実利重視の管理に最も合う安定した金運です',
    es: 'Flujo financiero estable, ideal para revisar presupuestos, gastos fijos y valor práctico',
  },
  PYEONGWAN: {
    ko: '불확실한 수익 기대나 위험 자산 비중 확대는 자제하고 현금 흐름을 지키는 데 집중하세요',
    en: 'Avoid speculative bets or higher risk exposure; focus on protecting cash flow',
    zh: '减少对不确定收益的期待或提高风险敞口，专注守住现金流',
    ja: '不確実な利益期待やリスク資産の比率拡大は控え、キャッシュフローを守ることに集中しましょう',
    es: 'Evita apuestas especulativas o mayor riesgo; prioriza proteger tu flujo de caja',
  },
  JEONGGWAN: {
    ko: '규칙과 계약 조건에 따른 정당한 대가·급여·정산 흐름을 차분히 챙기는 것이 유리합니다',
    en: 'Favor steady compensation, salary, or settlements aligned with clear rules and contracts',
    zh: '顺着规则与合同条款稳妥收取正当报酬、薪资或结算更有利',
    ja: 'ルールや契約条件に沿った正当な対価・給与・精算の流れを着実に押さえるのが有利です',
    es: 'Conviene respaldar ingresos y pagos bajo reglas y contratos claros',
  },
  PYEONIN: {
    ko: '익숙하지 않은 투자 권유나 복잡한 금전 제안은 미루고 검증된 기준만 따르세요',
    en: 'Defer unfamiliar investment pitches or complex deals and stick to proven criteria',
    zh: '暂缓不熟悉的投资邀约或复杂财务提议，只遵循经过验证的标准',
    ja: '不慣れな投資話や複雑な金銭の提案は先送りし、検証済みの基準だけを守りましょう',
    es: 'Pospón ofertas poco conocidas o tratos complejos y apégate a criterios probados',
  },
  JEONGIN: {
    ko: '학습·자료·기반 마련을 위한 지출은 의미가 있으나 겉치레성 소비는 줄이는 편이 좋습니다',
    en: 'Spending on learning, materials, and foundations is meaningful; trim showy expenses',
    zh: '用于学习、资料与打基础的支出有意义，宜减少排场型消费',
    ja: '学びや資料、土台づくりのための出費には意味がありますが、見栄のための消費は減らすのがよいでしょう',
    es: 'Invertir en aprendizaje, recursos y bases tiene sentido; recorta gastos de apariencia',
  },
};

const UNSEONG_DETAIL_MAP: Record<
  string,
  { relTip: Record<LangCode, string>; moneyTip: Record<LangCode, string> }
> = {
  JANGSAENG: {
    relTip: {
      ko: '새롭게 트이는 인연과 대화를 가볍게 시작하기 좋습니다.',
      en: 'Good for starting fresh connections and light conversations.',
      zh: '适合轻松开启新的缘分与交流。',
      ja: '新しく開ける縁や会話を軽やかに始めるのに向いています。',
      es: 'Ideal para iniciar contactos nuevos y conversaciones ligeras.',
    },
    moneyTip: {
      ko: '작은 씨앗을 심듯 소액·소규모부터 차근히 굴려 보세요.',
      en: 'Start small like planting a seed and build gradually.',
      zh: '像播下小种子一样，从小额、小规模开始稳步运作。',
      ja: '小さな種をまくように、少額・小規模から着実に回してみましょう。',
      es: 'Empieza en pequeño, como plantar una semilla, y avanza poco a poco.',
    },
  },
  MOKYOK: {
    relTip: {
      ko: '분위기나 감정에 휩쓸려 약속이나 친분을 성급히 단정 짓지 마세요.',
      en: 'Do not rush promises or closeness based on mood or atmosphere.',
      zh: '不要被氛围或情绪裹挟，草率断定约定或亲疏。',
      ja: '雰囲気や感情に流されて、約束や親しさを性急に決めつけないでください。',
      es: 'No apresures promesas ni vínculos por el ambiente o el ánimo.',
    },
    moneyTip: {
      ko: '기분 따라 돈이 새기 쉬우니 충동 결제를 잠시 보류하세요.',
      en: 'Mood-driven spending leaks easily; hold off on impulse payments.',
      zh: '情绪化花钱容易漏财，冲动付款请先暂缓。',
      ja: '気分でお金が漏れやすいので、衝動的な決済は少し保留しましょう。',
      es: 'El gasto por impulso suele filtrarse; pospón pagos apresurados.',
    },
  },
  GWANDAE: {
    relTip: {
      ko: '대외적 역할과 체면이 살아나니 자리 잡는 흐름에 맞춰 말과 행동을 정돈하세요.',
      en: 'External roles and standing gain traction; align words and actions as you settle in.',
      zh: '对外角色与体面回升，顺应渐稳的节奏整理言行。',
      ja: '対外的な役割や体面が活きる流れなので、落ち着くペースに合わせて言動を整えましょう。',
      es: 'Ganan peso tu rol y presencia; ordena tus palabras y actos al asentarte.',
    },
    moneyTip: {
      ko: '업무·활동 비용을 정리하고 실무 기준을 세우기에 알맞습니다.',
      en: 'Suitable for tidying work/activity expenses and setting practical standards.',
      zh: '适合整理工作与活动开支，建立务实标准。',
      ja: '業務や活動の経費を整理し、実務の基準を整えるのに適しています。',
      es: 'Adecuado para ordenar gastos de actividad y fijar criterios prácticos.',
    },
  },
  GEONROK: {
    relTip: {
      ko: '주도권이 생기는 만큼 상대를 누르기보다 기준을 명확히 제시하며 조율하세요.',
      en: 'With more initiative, state clear standards and coordinate rather than pressuring others.',
      zh: '掌握主动权的同时，明确提出标准并协调，而非压制他人。',
      ja: '主導権が生まれる分、相手を押さえ込むより基準を明確に示して調整しましょう。',
      es: 'Con mayor iniciativa, expón criterios claros y coordina en lugar de imponer.',
    },
    moneyTip: {
      ko: '본인이 감당할 수 있는 범위 안에서 주도적으로 수익·실무를 챙기세요.',
      en: 'Take proactive care of earnings and tasks within what you can comfortably manage.',
      zh: '在自身可承受范围内，主动把控收益与实务。',
      ja: '自分が無理なく管理できる範囲内で、主体的に収益や実務を押さえましょう。',
      es: 'Gestiona ingresos y tareas con iniciativa dentro de un margen manejable.',
    },
  },
  JEWANG: {
    relTip: {
      ko: '에너지가 강하게 몰리는 날이니 독단이나 고집으로 주변을 피곤하게 하지 마세요.',
      en: 'Energy peaks strongly; avoid unilateral stubbornness that tires those around you.',
      zh: '能量高度集中，避免独断或固执让周围人感到疲惫。',
      ja: 'エネルギーが強く集まる日なので、独断や意固地さで周囲を疲れさせないでください。',
      es: 'La energía es intensa; evita la terquedad unilateral que agota a otros.',
    },
    moneyTip: {
      ko: '기세가 강할수록 과욕과 무리한 베팅을 경계하며 균형을 잡으세요.',
      en: 'The stronger the momentum, the more you should guard against overreach and balance risk.',
      zh: '气势越强越要防范贪多与冒进，保持平衡。',
      ja: '勢いが強い時ほど過欲や無理な勝負を戒め、バランスを取りましょう。',
      es: 'Cuanto mayor sea el impulso, más conviene evitar excesos y equilibrar el riesgo.',
    },
  },
  SOE: {
    relTip: {
      ko: '한발 물러서서 듣는 자세가 관계의 피로를 줄여 줍니다.',
      en: 'Stepping back to listen reduces relational fatigue.',
      zh: '退后一步倾听，能减轻人际疲惫。',
      ja: '一歩引いて聞く姿勢が人間関係の疲れを和らげます。',
      es: 'Dar un paso atrás para escuchar reduce el desgaste en las relaciones.',
    },
    moneyTip: {
      ko: '새로운 지출을 늘리기보다 기존 거래와 미수·정산을 마무리하세요.',
      en: 'Focus on wrapping up existing deals and settlements rather than adding new expenses.',
      zh: '与其增加新支出，不如收尾现有交易与未结款项。',
      ja: '新しい出費を増やすより、既存の取引や未収・精算をまとめることを優先しましょう。',
      es: 'Prioriza cerrar acuerdos y cobros pendientes antes que sumar gastos nuevos.',
    },
  },
  BYEONG: {
    relTip: {
      ko: '컨디션 저하가 말실수로 이어질 수 있으니 무리한 모임은 줄이세요.',
      en: 'Low stamina can turn into slips of the tongue; trim heavy gatherings.',
      zh: '状态不佳容易口误，宜减少勉强的聚会。',
      ja: 'コンディション低下が言い間違いにつながりやすいので、無理な集まりは控えましょう。',
      es: 'El cansancio puede provocar descuidos al hablar; reduce reuniones exigentes.',
    },
    moneyTip: {
      ko: '피곤할 때 내리는 금전 판단은 실수가 잦으니 중요한 결정은 미루세요.',
      en: 'Financial decisions made when tired are prone to error; postpone major choices.',
      zh: '疲惫时做财务判断容易出错，重要决定请延后。',
      ja: '疲れている時の金銭判断はミスが多いので、重要な決定は先延ばしにしましょう。',
      es: 'Las decisiones financieras cansado suelen fallar; pospón las importantes.',
    },
  },
  SA: {
    relTip: {
      ko: '정리할 관계와 덜어낼 약속을 차분히 구분하기 좋은 국면입니다.',
      en: 'A calm moment to sort out relationships or commitments to let go of.',
      zh: '适合沉着梳理需要整理的关系与卸下的约定。',
      ja: '整理する関係や手放す約束を落ち着いて見極めやすい局面です。',
      es: 'Buen momento para distinguir con calma qué vínculos o compromisos soltar.',
    },
    moneyTip: {
      ko: '불필요한 지출 항목과 새는 비용을 끊어 내는 정리가 필요합니다.',
      en: 'Trim unnecessary expenses and cut off small financial leaks.',
      zh: '需要清理不必要的开支项目，堵住零散漏财。',
      ja: '不要な支出項目や漏れ出るコストを断ち切る整理が必要です。',
      es: 'Conviene recortar gastos innecesarios y frenar pequeñas fugas.',
    },
  },
  MYO: {
    relTip: {
      ko: '겉으로 벌리기보다 가까운 사람과의 내실을 다지는 편이 어울립니다.',
      en: 'Better to deepen inner trust with close people than expand outward.',
      zh: '比起向外扩张，更适合与亲近之人夯实内在默契。',
      ja: '外へ広げるより、身近な人との内実を固める方が合っています。',
      es: 'Conviene afianzar la cercanía con personas de confianza más que ampliar hacia fuera.',
    },
    moneyTip: {
      ko: '자금을 바깥으로 쓰기보다 안으로 거두어 점검·보관하는 데 집중하세요.',
      en: 'Focus on consolidating, reviewing, and holding funds rather than spending outward.',
      zh: '与其向外花钱，不如把资金收回盘点与妥善保管。',
      ja: '資金を外へ使うより、内に収めて点検・保管することに集中しましょう。',
      es: 'Enfócate en revisar, ordenar y resguardar recursos antes que gastar hacia fuera.',
    },
  },
  JEOL: {
    relTip: {
      ko: '변화의 경계선에 있으므로 섣부른 다툼이나 단절 선언은 삼가세요.',
      en: 'At a turning threshold, avoid hasty arguments or abrupt cutoffs.',
      zh: '处于转变关口，切忌仓促争执或贸然断交。',
      ja: '変化の境目にあるため、性急な言い争いや断絶宣言は控えましょう。',
      es: 'En un umbral de cambio, evita discusiones apresuradas o rupturas bruscas.',
    },
    moneyTip: {
      ko: '방향이 바뀌는 시점에는 큰돈이 오가는 계약을 서두르지 마세요.',
      en: 'Do not rush high-stakes contracts while direction is shifting.',
      zh: '方向转换之际，不要急于敲定大额合同。',
      ja: '方向が変わる時期には、大きなお金が動く契約を急がないでください。',
      es: 'No apresures contratos de alto monto mientras cambia el rumbo.',
    },
  },
  TAE: {
    relTip: {
      ko: '구상과 탐색 단계이니 상대의 의도와 맥락을 조용히 살피며 호흡을 맞추세요.',
      en: 'In an exploratory phase, quietly read context and match pace.',
      zh: '处于构思与摸索阶段，静心观察对方意图并调整节奏。',
      ja: '構想や模索の段階なので、相手の意図や文脈を静かに見守りながら呼吸を合わせましょう。',
      es: 'En fase de exploración, observa el contexto y acompasa el ritmo con calma.',
    },
    moneyTip: {
      ko: '당장 큰 수익을 내기보다 조건을 살피며 밑그림을 그리는 시기로 보세요.',
      en: 'Treat this as a time to inspect terms and sketch plans rather than chase quick gains.',
      zh: '与其急于求成获利，不如考察条件、绘制蓝图。',
      ja: 'すぐに大きな利益を出すより、条件を見極めながら下絵を描く時期と捉えましょう。',
      es: 'Más que buscar ganancias rápidas, analiza condiciones y traza el plan.',
    },
  },
  YANG: {
    relTip: {
      ko: '기운을 기르는 단계이므로 관계를 서두르지 말고 잔잔한 흐름을 유지하세요.',
      en: 'While energy is nurturing, keep relationships steady without rushing.',
      zh: '处于养气阶段，关系不必急进，保持平缓节奏。',
      ja: '気を養う段階なので、関係を急がず穏やかな流れを保ちましょう。',
      es: 'Mientras se nutre la energía, mantén un ritmo sereno sin forzar vínculos.',
    },
    moneyTip: {
      ko: '큰 변동 없이 현상 유지와 기본기 관리에 힘을 싣는 것이 좋습니다.',
      en: 'Good for steady maintenance and tending fundamentals without big swings.',
      zh: '宜维持现状、巩固基本功，避免大幅波动。',
      ja: '大きな変動なく現状維持と基本のケアに力を入れるのがよいでしょう。',
      es: 'Favorece mantener lo estable y cuidar los fundamentos sin grandes cambios.',
    },
  },
};

function toSafeText(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value && typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    if (typeof obj.message === 'string' && obj.message.trim()) return obj.message;
    if (typeof obj.summary === 'string' && obj.summary.trim()) return obj.summary;
    if (typeof obj.title === 'string' && obj.title.trim()) return obj.title;
  }
  return fallback;
}

function resolveSipsinText(code: string | undefined, label: string | undefined, lang: LangCode): string {
  const c = String(code || '').trim().toUpperCase();
  if (c && SIPSIN_MAP[c]) {
    return SIPSIN_MAP[c][lang] || SIPSIN_MAP[c].ko;
  }
  const l = String(label || '').trim();
  const lUpper = l.toUpperCase();
  if (lUpper && SIPSIN_MAP[lUpper]) {
    return SIPSIN_MAP[lUpper][lang] || SIPSIN_MAP[lUpper].ko;
  }
  return l || c || I18N[lang].sipsinBadge;
}

function resolveUnseongText(code: string | undefined, label: string | undefined, lang: LangCode): string {
  const c = String(code || '').trim().toUpperCase();
  if (c && UNSEONG_MAP[c]) {
    return UNSEONG_MAP[c][lang] || UNSEONG_MAP[c].ko;
  }
  const l = String(label || '').trim();
  const lUpper = l.toUpperCase();
  if (lUpper && UNSEONG_MAP[lUpper]) {
    return UNSEONG_MAP[lUpper][lang] || UNSEONG_MAP[lUpper].ko;
  }
  return l || c || I18N[lang].unseongBadge;
}

function resolveLuckyColorTheme(colorKey: string | undefined, lang: LangCode): LuckyColorTheme & { displayName: string } {
  if (!colorKey) {
    const base = LUCKY_COLOR_THEME_MAP.navy;
    return { ...base, displayName: base.labels[lang] || base.labels.ko };
  }
  const normalized = colorKey.trim().toLowerCase();
  if (LUCKY_COLOR_THEME_MAP[normalized]) {
    const base = LUCKY_COLOR_THEME_MAP[normalized];
    return { ...base, displayName: base.labels[lang] || base.labels.ko };
  }
  for (const [k, theme] of Object.entries(LUCKY_COLOR_THEME_MAP)) {
    if (normalized.includes(k)) {
      return { ...theme, displayName: theme.labels[lang] || theme.labels.ko };
    }
  }
  return {
    labels: {
      ko: colorKey.trim(),
      en: colorKey.trim(),
      zh: colorKey.trim(),
      ja: colorKey.trim(),
      es: colorKey.trim(),
    },
    displayName: colorKey.trim(),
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

function formatLeafValue(val: unknown, lang: LangCode): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val).trim();
  }
  if (Array.isArray(val)) {
    return val
      .map((item) => formatLeafValue(item, lang))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof val === 'object') {
    return Object.entries(val as Record<string, unknown>)
      .map(([k, v]) => {
        const formatted = formatLeafValue(v, lang);
        if (!formatted) return '';
        const label = FIELD_LABELS[k]?.[lang] || FIELD_LABELS[k]?.ko || k;
        return `${label}: ${formatted}`;
      })
      .filter(Boolean)
      .join('\n');
  }
  return '';
}

function buildFallbackRelationText(
  sipsinCode: string,
  unseongCode: string,
  unseongLabel: string,
  lang: LangCode
): string {
  const s = I18N[lang];
  const relBase =
    SIPSIN_RELATION_MAP[sipsinCode]?.[lang] ||
    SIPSIN_RELATION_MAP[sipsinCode]?.ko ||
    s.defaultRelationTip(unseongLabel);
  const unseongEntry = UNSEONG_DETAIL_MAP[unseongCode];
  const relTip =
    unseongEntry?.relTip[lang] ||
    unseongEntry?.relTip.ko ||
    s.defaultRelationTip(unseongLabel);

  return `${relBase}. ${relTip}`;
}

function buildFallbackWealthText(
  sipsinCode: string,
  unseongCode: string,
  unseongLabel: string,
  lang: LangCode
): string {
  const s = I18N[lang];
  const moneyBase =
    SIPSIN_MONEY_MAP[sipsinCode]?.[lang] ||
    SIPSIN_MONEY_MAP[sipsinCode]?.ko ||
    s.defaultMoneyTip(unseongLabel);
  const unseongEntry = UNSEONG_DETAIL_MAP[unseongCode];
  const moneyTip =
    unseongEntry?.moneyTip[lang] ||
    unseongEntry?.moneyTip.ko ||
    s.defaultMoneyTip(unseongLabel);

  return `${moneyBase}. ${moneyTip}`;
}

function buildTheoryFallbackCards(
  data: DailyFortuneResult,
  compositeScore: number,
  monthUsed: number,
  monthlyFortunes: MonthlyFortuneItem[] | undefined,
  lang: LangCode
): FortuneCardItem[] {
  const s = I18N[lang];
  const sipsinCode = String(data.factors?.sipsin?.code || '').toUpperCase();
  const unseongCode = String(data.factors?.unseong?.code || '').toUpperCase();
  const sipsinLabel = resolveSipsinText(data.factors?.sipsin?.code, data.factors?.sipsin?.label, lang);
  const unseongLabel = resolveUnseongText(data.factors?.unseong?.code, data.factors?.unseong?.label, lang);
  const birthGanji = data.ganji?.birthDayGanji || s.birthGanji;
  const todayGanji = data.ganji?.todayGanji || s.todayGanji;
  const monthItem = monthlyFortunes?.find((m) => m.month === monthUsed);
  const monthSummary = monthItem?.summary ? ` ${toSafeText(monthItem.summary)}` : '';

  return [
    {
      key: 'theory_detail',
      title: s.theoryDetailTitle,
      primary: true,
      text: s.theoryDetailText(
        birthGanji,
        todayGanji,
        sipsinLabel,
        unseongLabel,
        compositeScore,
        monthSummary
      ),
    },
    {
      key: 'theory_advice',
      title: s.theoryAdviceTitle,
      text: s.theoryAdviceText(sipsinLabel, unseongLabel),
    },
    {
      key: 'theory_caution',
      title: s.theoryCautionTitle,
      text: s.theoryCautionText(sipsinLabel, unseongLabel),
    },
    {
      key: 'theory_relationship',
      title: s.theoryRelationshipTitle,
      text: buildFallbackRelationText(sipsinCode, unseongCode, unseongLabel, lang),
    },
    {
      key: 'theory_wealth',
      title: s.theoryWealthTitle,
      text: buildFallbackWealthText(sipsinCode, unseongCode, unseongLabel, lang),
    },
  ];
}

function buildFlexibleCards(
  data: DailyFortuneResult,
  compositeScore: number,
  monthUsed: number,
  monthlyFortunes: MonthlyFortuneItem[] | undefined,
  lang: LangCode
): FortuneCardItem[] {
  const s = I18N[lang];
  const cards: FortuneCardItem[] = [];
  const seen = new Set<string>();
  const { relationship, wealth } = extractDailyRelationshipAndWealth(data?.content);

  const pushExplicitCard = (key: string, title: string, rawText: string, primary = false) => {
    const text = rawText.trim();
    if (!text) return;
    const dedup = `${title}::${text}`;
    if (seen.has(dedup)) return;
    seen.add(dedup);
    cards.push({ key, title, text, primary });
  };

  const pushCard = (key: string, rawVal: unknown, primary = false) => {
    if (key === 'relationsMoney') {
      pushExplicitCard(
        'relationship',
        FIELD_LABELS.relationship?.[lang] || FIELD_LABELS.relationship.ko,
        relationship
      );
      pushExplicitCard(
        'wealth',
        FIELD_LABELS.wealth?.[lang] || FIELD_LABELS.wealth.ko,
        wealth
      );
      return;
    }

    if (key === 'relationship' && relationship) {
      pushExplicitCard(
        'relationship',
        FIELD_LABELS.relationship?.[lang] || FIELD_LABELS.relationship.ko,
        relationship
      );
      return;
    }

    if (key === 'wealth' && wealth) {
      pushExplicitCard(
        'wealth',
        FIELD_LABELS.wealth?.[lang] || FIELD_LABELS.wealth.ko,
        wealth
      );
      return;
    }

    const text = formatLeafValue(rawVal, lang);
    if (!text) return;
    const title = FIELD_LABELS[key]?.[lang] || FIELD_LABELS[key]?.ko || key;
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
        const title = toSafeText(obj.title || obj.label || obj.category, s.itemFallbackTitle(idx));
        const text = formatLeafValue(
          obj.text ?? obj.summary ?? obj.description ?? obj.content ?? obj.value ?? obj,
          lang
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
      pushCard(fieldKey, (data as Record<string, unknown>)[fieldKey], cards.length === 0 && fieldKey === 'summary');
    }
  }

  if (cards.length === 0) {
    return buildTheoryFallbackCards(data, compositeScore, monthUsed, monthlyFortunes, lang);
  }

  return cards;
}

export const DailyFortuneSection: React.FC<DailyFortuneSectionProps> = ({
  lang = 'ko',
  data,
  isLoading,
  errorMsg,
  monthlyFortunes,
  weatherInput,
  usMarketChangePct,
}) => {
  const activeLang = normalizeLangCode(lang);
  const s = I18N[activeLang] || I18N.ko;
  const targetMonth = extractMonthFromDateStr(data?.date);
  const safeErrorMsg = toSafeText(errorMsg);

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

  const sipsinText = useMemo(
    () => resolveSipsinText(data?.factors?.sipsin?.code, data?.factors?.sipsin?.label, activeLang),
    [data?.factors?.sipsin?.code, data?.factors?.sipsin?.label, activeLang]
  );

  const unseongText = useMemo(
    () => resolveUnseongText(data?.factors?.unseong?.code, data?.factors?.unseong?.label, activeLang),
    [data?.factors?.unseong?.code, data?.factors?.unseong?.label, activeLang]
  );

  const luckyColorTheme = useMemo(
    () => resolveLuckyColorTheme(data?.luckyColorKey, activeLang),
    [data?.luckyColorKey, activeLang]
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

    const titleFromData = contentObj?.title ? toSafeText(contentObj.title).trim() : '';
    const summaryFromData = contentObj?.summary ? toSafeText(contentObj.summary).trim() : '';

    const grade = titleFromData || `${sipsinText} · ${unseongText}`;
    const score = composite.finalScore;

    if (summaryFromData) {
      return {
        grade,
        score,
        comment: `${score}${s.scoreBasis} · ${summaryFromData}`,
      };
    }

    const levelComment =
      score >= 80 ? s.levelHigh : score >= 65 ? s.levelMid : s.levelLow;

    return {
      grade,
      score,
      comment: `${score}${s.scoreBasis} · ${levelComment}`,
    };
  }, [data, composite, sipsinText, unseongText, s]);

  const cards = useMemo(() => {
    if (!data || !composite) return [];
    return buildFlexibleCards(
      data,
      composite.finalScore,
      composite.monthUsed,
      monthlyFortunes,
      activeLang
    );
  }, [data, composite, monthlyFortunes, activeLang]);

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
          <h3>{s.sectionTitle}</h3>
          {data?.date && (
            <p className="daily-fortune-date">
              {s.baseDate}: {data.date}
              {data.ganji?.todayGanji ? ` · ${s.todayGanji} ${data.ganji.todayGanji}` : ''}
              {data.ganji?.birthDayGanji ? ` · ${s.birthGanji} ${data.ganji.birthDayGanji}` : ''}
            </p>
          )}
        </div>
      </div>

      {isLoading && !data && (
        <div className="status-panel">{s.loading}</div>
      )}
      {safeErrorMsg && <div className="status-panel error">{safeErrorMsg}</div>}

      {data && review && composite && (
        <div className="daily-fortune-body">
          <div className="daily-fortune-review">
            <div className="daily-fortune-review-top">
              <span className="daily-review-grade">
                {s.reviewPrefix} · {review.grade}
              </span>
              <span className="daily-review-score">
                {review.score}
                {s.scoreUnit}
              </span>
            </div>
            <p className="daily-fortune-review-text">{review.comment}</p>
            <p className="daily-weight-caption">
              {s.weightCaption(
                composite.parts.sipsinUnseong.raw,
                composite.parts.monthlyTojeong.raw,
                composite.parts.weather.raw,
                composite.parts.usMarket.raw
              )}
            </p>
          </div>

          <div className="daily-fortune-badges">
            {(data.factors?.sipsin?.code || data.factors?.sipsin?.label) && (
              <span className="daily-badge">
                {s.sipsinBadge}: {sipsinText}
              </span>
            )}
            {(data.factors?.unseong?.code || data.factors?.unseong?.label) && (
              <span className="daily-badge">
                {s.unseongBadge}: {unseongText}
              </span>
            )}
            {data.luckyColorKey && (
              <span className="daily-badge">
                {s.luckyColorBadge}: {luckyColorTheme.displayName}
              </span>
            )}
            {singleDigitLuckyNumber !== null && (
              <span className="daily-badge">
                {s.luckyNumberBadge}: <strong>{singleDigitLuckyNumber}</strong>
              </span>
            )}
          </div>

          <div className="daily-fortune-grid">
            {cards.map((card) => (
              <div
                key={card.key}
                className={`daily-fortune-item-card${card.primary ? ' is-primary' : ''}`}
              >
                <div className="daily-fortune-item-title">{toSafeText(card.title)}</div>
                <p className="daily-fortune-item-text" style={{ whiteSpace: 'pre-line' }}>
                  {toSafeText(card.text)}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};