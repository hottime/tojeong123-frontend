import type { MonthlyFortuneItem } from '../components/FortuneDetail';

export interface WeatherScoreInput {
  weatherCode?: number;
  precipitationMm?: number;
  tempMinC?: number;
  tempMaxC?: number;
}

export interface CompositeDailyScoreInput {
  baseSipsinUnseongScore: number; // 0 ~ 100
  targetMonth: number; // 1 ~ 12 (오늘 운세 기준일의 월)
  monthlyFortunes?: MonthlyFortuneItem[];
  weather?: WeatherScoreInput;
  usMarketChangePct?: number; // 예: +0.85, -1.20
}

export interface CompositeDailyScoreResult {
  finalScore: number;
  monthUsed: number;
  parts: {
    sipsinUnseong: { raw: number; weighted: number; weight: number };
    monthlyTojeong: { raw: number; weighted: number; weight: number; note: string };
    weather: { raw: number; weighted: number; weight: number; note: string };
    usMarket: { raw: number; weighted: number; weight: number; note: string };
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function scoreMonthlyTojeongByCurrentMonth(
  month: number,
  months?: MonthlyFortuneItem[]
): { score: number; note: string } {
  const safeMonth = clamp(month || new Date().getMonth() + 1, 1, 12);
  const item = months?.find((m) => m.month === safeMonth);
  const text = `${item?.title || ''} ${item?.summary || ''} ${item?.detail || ''}`.trim();

  if (!text) {
    return { score: 70, note: `${safeMonth}월 토정비결 기준값(70점)` };
  }

  let score = 70;
  const positiveKeywords = [
    '길',
    '대길',
    '성공',
    '이득',
    '재물',
    '귀인',
    '화합',
    '평안',
    '형통',
    '기쁨',
  ];
  const negativeKeywords = [
    '조심',
    '주의',
    '다툼',
    '시비',
    '손재',
    '구설',
    '근심',
    '어렵',
    '해로',
    '액운',
    '불리',
  ];

  for (const kw of positiveKeywords) {
    if (text.includes(kw)) score += 3;
  }
  for (const kw of negativeKeywords) {
    if (text.includes(kw)) score -= 4;
  }

  const finalMonthScore = Math.round(clamp(score, 25, 95));
  return {
    score: finalMonthScore,
    note: `${safeMonth}월 토정비결 ${finalMonthScore}점`,
  };
}

export function scoreWeatherToday(w?: WeatherScoreInput): { score: number; note: string } {
  if (!w) {
    return { score: 70, note: '날씨 기준값(70점)' };
  }

  let score = 74;
  const precip = typeof w.precipitationMm === 'number' ? w.precipitationMm : 0;
  if (precip >= 10) score -= 18;
  else if (precip > 0) score -= 8;

  if (typeof w.tempMaxC === 'number' && w.tempMaxC >= 33) score -= 10;
  if (typeof w.tempMinC === 'number' && w.tempMinC <= -10) score -= 10;

  if (typeof w.weatherCode === 'number') {
    if (w.weatherCode === 0 || w.weatherCode === 1) score += 6;
    else if (w.weatherCode >= 61) score -= 10;
  }

  const finalWeatherScore = Math.round(clamp(score, 25, 95));
  return {
    score: finalWeatherScore,
    note: `날씨 ${finalWeatherScore}점`,
  };
}

export function scoreUsMarketIndex(changePct?: number): { score: number; note: string } {
  if (typeof changePct !== 'number' || Number.isNaN(changePct)) {
    return { score: 70, note: '미증시 기준값(70점)' };
  }

  const raw = 70 + changePct * 10;
  const finalMarketScore = Math.round(clamp(raw, 25, 95));
  const sign = changePct > 0 ? `+${changePct.toFixed(2)}%` : `${changePct.toFixed(2)}%`;

  return {
    score: finalMarketScore,
    note: `미증시(${sign}) ${finalMarketScore}점`,
  };
}

export function computeCompositeDailyScore(
  input: CompositeDailyScoreInput
): CompositeDailyScoreResult {
  const sipsinRaw = Math.round(clamp(Number(input.baseSipsinUnseongScore ?? 70), 0, 100));
  const monthRes = scoreMonthlyTojeongByCurrentMonth(
    input.targetMonth,
    input.monthlyFortunes
  );
  const weatherRes = scoreWeatherToday(input.weather);
  const marketRes = scoreUsMarketIndex(input.usMarketChangePct);

  // 가중치: 명리 80% · 토정월운 10% · 날씨 6% · 미증시 4%
  const wSipsin = sipsinRaw * 0.8;
  const wMonth = monthRes.score * 0.1;
  const wWeather = weatherRes.score * 0.06;
  const wMarket = marketRes.score * 0.04;

  const finalScore = Math.round(clamp(wSipsin + wMonth + wWeather + wMarket, 0, 100));

  return {
    finalScore,
    monthUsed: clamp(input.targetMonth || new Date().getMonth() + 1, 1, 12),
    parts: {
      sipsinUnseong: {
        raw: sipsinRaw,
        weighted: Number(wSipsin.toFixed(1)),
        weight: 0.8,
      },
      monthlyTojeong: {
        raw: monthRes.score,
        weighted: Number(wMonth.toFixed(1)),
        weight: 0.1,
        note: monthRes.note,
      },
      weather: {
        raw: weatherRes.score,
        weighted: Number(wWeather.toFixed(1)),
        weight: 0.06,
        note: weatherRes.note,
      },
      usMarket: {
        raw: marketRes.score,
        weighted: Number(wMarket.toFixed(1)),
        weight: 0.04,
        note: marketRes.note,
      },
    },
  };
}