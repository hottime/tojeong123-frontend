import type { WeatherScoreInput } from '../utils/compositeDailyScore';

export interface FetchTodayWeatherParams {
  date?: string; // YYYY-MM-DD (오늘 기준일)
  lat?: number;
  lon?: number;
  signal?: AbortSignal;
}

interface WeatherCacheEntry {
  expiresAt: number;
  data: WeatherScoreInput;
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const todayWeatherCache = new Map<string, WeatherCacheEntry>();

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function firstArrayNumber(value: unknown): number | undefined {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  return toFiniteNumber(value[0]);
}

export function normalizeTodayWeather(raw: unknown): WeatherScoreInput | undefined {
  const root = asRecord(raw);
  if (!root) return undefined;

  const current = asRecord(root.current) ?? asRecord(root.current_weather) ?? root;
  const daily = asRecord(root.daily) ?? root;

  const weather: WeatherScoreInput = {
    weatherCode: toFiniteNumber(
      current.weather_code ?? current.weatherCode ?? root.weatherCode
    ),
    precipitationMm: toFiniteNumber(
      current.precipitation ??
        current.precipitationMm ??
        firstArrayNumber(daily.precipitation_sum) ??
        root.precipitationMm
    ),
    tempMinC: toFiniteNumber(
      firstArrayNumber(daily.temperature_2m_min) ?? root.tempMinC
    ),
    tempMaxC: toFiniteNumber(
      firstArrayNumber(daily.temperature_2m_max) ?? root.tempMaxC
    ),
    tempC: toFiniteNumber(
      current.temperature_2m ?? current.temperature ?? current.tempC ?? root.tempC
    ),
    humidityPct: toFiniteNumber(
      current.relative_humidity_2m ?? current.humidityPct ?? root.humidityPct
    ),
    discomfortIndex: toFiniteNumber(
      root.discomfortIndex ?? current.discomfortIndex
    ),
    pressureHpa: toFiniteNumber(
      current.pressure_msl ??
        current.surface_pressure ??
        current.pressureHpa ??
        root.pressureHpa
    ),
  };

  const hasAnyNumericField = Object.values(weather).some(
    (v) => typeof v === 'number' && Number.isFinite(v)
  );
  return hasAnyNumericField ? weather : undefined;
}

export async function fetchTodayWeatherScoreInput(
  params: FetchTodayWeatherParams = {}
): Promise<WeatherScoreInput | undefined> {
  const lat = params.lat ?? 37.5665;
  const lon = params.lon ?? 126.978;
  const date = params.date ?? new Date().toISOString().slice(0, 10);
  const cacheKey = `today:${date}:${lat.toFixed(3)}:${lon.toFixed(3)}`;

  const cached = todayWeatherCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data;
  }

  const query = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: 'temperature_2m,relative_humidity_2m,precipitation,weather_code,pressure_msl',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
    timezone: 'Asia/Seoul',
    start_date: date,
    end_date: date,
  });

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${query.toString()}`,
    { signal: params.signal }
  );
  if (!response.ok) {
    throw new Error(`Today weather fetch failed: ${response.status}`);
  }

  const payload: unknown = await response.json();
  const normalized = normalizeTodayWeather(payload);
  if (normalized) {
    todayWeatherCache.set(cacheKey, {
      expiresAt: Date.now() + CACHE_TTL_MS,
      data: normalized,
    });
  }
  return normalized;
}