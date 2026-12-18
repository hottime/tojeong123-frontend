import type { MonthlyFortuneItem } from '../components/FortuneDetail';

export interface WeatherScoreInput {
  weatherCode?: number;
  precipitationMm?: number;
  tempMinC?: number;
  tempMaxC?: number;
  tempC?: number; // 현재 기온 (°C)
  humidityPct?: number; // 상대습도 (0 ~ 100%)
  discomfortIndex?: number; // 불쾌지수 (없으면 tempC + humidityPct로 계산)
  pressureHpa?: number; // 해면기압 (hPa, 기준 약 1012~1022)
}

export interface CompositeDailyScoreInput {
  baseSipsinUnseongScore: number; // 0 ~ 100
  targetMonth: number; // 1 ~ 12 (오늘 운세 기준일의 월)
  monthlyFortunes?: MonthlyFortuneItem[];
  weather?: WeatherScoreInput;
}

export interface CompositeDailyScoreResult {
  finalScore: number;
  monthUsed: number;
  weatherApplied: boolean;
  parts: {
    sipsinUnseong: { raw: number; weighted: number; weight: number };
    monthlyTojeong: { raw: number; weighted: number; weight: number; note: string };
    weather: { raw: number; weighted: number; weight: number; note: string };
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function isFiniteNum(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function hasWeatherData(w?: WeatherScoreInput): boolean {
  if (!w) return false;
  return (
    isFiniteNum(w.weatherCode) ||
    isFiniteNum(w.precipitationMm) ||
    isFiniteNum(w.tempMinC) ||
    isFiniteNum(w.tempMaxC) ||
    isFiniteNum(w.tempC) ||
    isFiniteNum(w.humidityPct) ||
    isFiniteNum(w.discomfortIndex) ||
    isFiniteNum(w.pressureHpa)
  );
}

/** 기상청식 불쾌지수(DI) 계산 */
export function calcDiscomfortIndex(tempC?: number, humidityPct?: number): number | undefined {
  if (!isFiniteNum(tempC) || !isFiniteNum(humidityPct)) return undefined;
  const h = clamp(humidityPct, 0, 100);
  return 0.81 * tempC + 0.01 * h * (0.99 * tempC - 14.3) + 46.3;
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
  if (!hasWeatherData(w)) {
    return { score: 70, note: '날씨 미연동 기준값(70점)' };
  }

  let score = 74;
  const notes: string[] = [];

  // 1. 강수량
  const precip = isFiniteNum(w?.precipitationMm) ? w.precipitationMm : 0;
  if (precip >= 10) {
    score -= 18;
    notes.push('강수 많음');
  } else if (precip > 0) {
    score -= 8;
    notes.push('비/눈');
  }

  // 2. 기온(최고/최저 + 현재 기온)
  if (isFiniteNum(w?.tempMaxC) && w.tempMaxC >= 33) {
    score -= 10;
    notes.push('폭염');
  }
  if (isFiniteNum(w?.tempMinC) && w.tempMinC <= -10) {
    score -= 10;
    notes.push('한파');
  }
  if (isFiniteNum(w?.tempC)) {
    if (w.tempC >= 16 && w.tempC <= 25) score += 4;
    else if (w.tempC >= 35 || w.tempC <= -15) score -= 8;
  }

  // 3. 날씨 코드 (WMO 기준)
  if (isFiniteNum(w?.weatherCode)) {
    if (w.weatherCode === 0 || w.weatherCode === 1) score += 6;
    else if (w.weatherCode >= 61) score -= 10;
  }

  // 4. 습도
  if (isFiniteNum(w?.humidityPct)) {
    const h = clamp(w.humidityPct, 0, 100);
    if (h >= 40 && h <= 60) {
      score += 4;
    } else if (h >= 85) {
      score -= 10;
      notes.push('다습');
    } else if (h >= 75) {
      score -= 5;
    } else if (h <= 25) {
      score -= 8;
      notes.push('건조');
    } else if (h <= 35) {
      score -= 4;
    }
  }

  // 5. 불쾌지수 (직접 전달값 우선, 없으면 기온+습도로 계산)
  const di = isFiniteNum(w?.discomfortIndex)
    ? w.discomfortIndex
    : calcDiscomfortIndex(w?.tempC, w?.humidityPct);

  if (isFiniteNum(di)) {
    if (di >= 83) {
      score -= 14;
      notes.push(`불쾌지수 ${Math.round(di)}`);
    } else if (di >= 80) {
      score -= 9;
      notes.push(`불쾌지수 ${Math.round(di)}`);
    } else if (di >= 75) {
      score -= 4;
    } else if (di < 60 && isFiniteNum(w?.tempC) && w.tempC < 5) {
      score -= 4;
    }
  }

  // 6. 기압 (해면기압 hPa)
  if (isFiniteNum(w?.pressureHpa)) {
    const p = w.pressureHpa;
    if (p >= 1012 && p <= 1022) {
      score += 3;
    } else if (p <= 998) {
      score -= 10;
      notes.push('저기압');
    } else if (p <= 1005) {
      score -= 5;
    } else if (p >= 1032) {
      score -= 5;
      notes.push('고기압');
    }
  }

  const finalWeatherScore = Math.round(clamp(score, 25, 95));
  const suffix = notes.length > 0 ? ` (${notes.slice(0, 2).join(', ')})` : '';
  return {
    score: finalWeatherScore,
    note: `날씨 ${finalWeatherScore}점${suffix}`,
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
  const weatherApplied = hasWeatherData(input.weather);
  const weatherRes = scoreWeatherToday(input.weather);

  // 가중치: 명리 80% · 토정월운 14% · 날씨 6%
  const wSipsin = sipsinRaw * 0.8;
  const wMonth = monthRes.score * 0.14;
  const wWeather = weatherRes.score * 0.06;

  const finalScore = Math.round(clamp(wSipsin + wMonth + wWeather, 0, 100));

  return {
    finalScore,
    monthUsed: clamp(input.targetMonth || new Date().getMonth() + 1, 1, 12),
    weatherApplied,
    parts: {
      sipsinUnseong: {
        raw: sipsinRaw,
        weighted: Number(wSipsin.toFixed(1)),
        weight: 0.8,
      },
      monthlyTojeong: {
        raw: monthRes.score,
        weighted: Number(wMonth.toFixed(1)),
        weight: 0.14,
        note: monthRes.note,
      },
      weather: {
        raw: weatherRes.score,
        weighted: Number(wWeather.toFixed(1)),
        weight: 0.06,
        note: weatherRes.note,
      },
    },
  };
}