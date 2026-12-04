import type { CommuteMode, WeatherData } from '../types/closet';
import { getCachedWeather, setCachedWeather } from './db';

const DEFAULT_COORDS = { lat: 25.033, lon: 121.5654, city: 'TAIPEI' };
const CACHE_TTL_MS = 30 * 60 * 1000;

function weatherCodeToLabel(code: number): string {
  if (code === 0) return '晴朗';
  if (code <= 3) return '多雲';
  if (code <= 48) return '有霧';
  if (code <= 67) return '有雨';
  if (code <= 77) return '降雪';
  if (code <= 82) return '陣雨';
  return '雷雨';
}

function getBrowserCoords(): Promise<{ lat: number; lon: number; city: string }> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      resolve(DEFAULT_COORDS);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(3)),
          lon: Number(pos.coords.longitude.toFixed(3)),
          city: 'LOCAL',
        });
      },
      () => resolve(DEFAULT_COORDS),
      { timeout: 3500, maximumAge: 600_000 }
    );
  });
}

export async function fetchTodayWeather(force = false): Promise<WeatherData> {
  if (!force) {
    const cached = await getCachedWeather();
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached;
    }
  }

  const coords = await getBrowserCoords();
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,apparent_temperature,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('無法取得即時天氣');
  }

  const data = (await res.json()) as {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      wind_speed_10m: number;
      weather_code: number;
    };
    daily: {
      temperature_2m_max: number[];
      temperature_2m_min: number[];
      precipitation_probability_max: number[];
    };
  };

  const weather: WeatherData = {
    city: coords.city,
    temp: Math.round(data.current.temperature_2m),
    apparentTemp: Math.round(data.current.apparent_temperature),
    tempMin: Math.round(data.daily.temperature_2m_min[0] ?? data.current.temperature_2m),
    tempMax: Math.round(data.daily.temperature_2m_max[0] ?? data.current.temperature_2m),
    windSpeed: Math.round(data.current.wind_speed_10m),
    rainProb: Math.round(data.daily.precipitation_probability_max[0] ?? 0),
    conditionLabel: weatherCodeToLabel(data.current.weather_code),
    fetchedAt: Date.now(),
  };

  await setCachedWeather(weather);
  return weather;
}

/**
 * 0-LLM Local Dressing Advice Rule Engine
 * Tailored for Scooter vs. Transit/Walking modes.
 */
export function getDressingAdvice(
  weather: WeatherData,
  mode: CommuteMode
): string {
  const { temp, windSpeed, rainProb } = weather;
  const effectiveTemp = mode === 'scooter' ? temp - (windSpeed >= 15 ? 4 : 3) : temp;

  const rainTip =
    rainProb >= 50
      ? mode === 'scooter'
        ? '降雨機率高，避開淺色長褲與麂皮鞋，備妥雨衣。'
        : '降雨機率偏高，建議深色下身與防水鞋款，記得帶傘。'
      : rainProb >= 30
        ? '偶有陣雨可能，建議隨身攜帶摺疊傘。'
        : '';

  let tempTip = '';
  if (mode === 'scooter') {
    if (effectiveTemp <= 15) {
      tempTip = `騎車迎風體感約 ${effectiveTemp}°C 偏冷，務必搭配防風保暖外套與長褲。`;
    } else if (effectiveTemp <= 21) {
      tempTip = `騎車迎風微涼（體感約 ${effectiveTemp}°C），建議加件防風薄外套或針織開襟衫。`;
    } else if (effectiveTemp <= 27) {
      tempTip = `氣溫舒適，騎車建議搭透氣防曬薄外套，下身選俐落好跨坐褲裝。`;
    } else {
      tempTip = `天氣炎熱，騎車注意防曬，選擇輕薄透氣上衣搭配防曬罩衫。`;
    }
  } else {
    if (effectiveTemp <= 15) {
      tempTip = `氣溫偏低，建議發熱內搭與保暖大衣，室內外採洋蔥式穿法。`;
    } else if (effectiveTemp <= 21) {
      tempTip = `涼爽舒適，薄長袖或襯衫外搭針織衫／西裝外套即可從容應對溫差。`;
    } else if (effectiveTemp <= 27) {
      tempTip = `溫暖舒適，單穿透氣上衣為主，進入冷氣房可備一件輕薄外搭。`;
    } else {
      tempTip = `高溫炎熱，優先選擇亞麻或純棉等透氣材質，搭配舒適好走的鞋履。`;
    }
  }

  return rainTip ? `${tempTip} ${rainTip}` : tempTip;
}
