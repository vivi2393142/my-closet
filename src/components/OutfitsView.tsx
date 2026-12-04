import { useEffect, useMemo, useState } from 'react';
import { Bike, Check, Footprints, Lock, RefreshCw, Sparkles, X } from 'lucide-react';
import {
  OCCASIONS,
  type CommuteMode,
  type Garment,
  type OutfitLog,
  type OutfitSuggestion,
  type WeatherData,
} from '../types/closet';
import { fetchTodayWeather, getDressingAdvice } from '../lib/weather';
import { getStoredCommuteMode, setStoredCommuteMode, upsertCachedOutfitLog } from '../lib/db';
import { api, buildCompactCloset } from '../lib/api';

interface OutfitsViewProps {
  garments: Garment[];
  recentLogs: OutfitLog[];
  lockedGarment: Garment | null;
  onClearLockedGarment: () => void;
  onSelectGarment: (g: Garment) => void;
  onLockGarment: (g: Garment) => void;
  onLoggedOotd: (log: OutfitLog, garmentIds: string[]) => void;
}

export function OutfitsView({
  garments,
  recentLogs,
  lockedGarment,
  onClearLockedGarment,
  onSelectGarment,
  onLockGarment,
  onLoggedOotd,
}: OutfitsViewProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [commuteMode, setCommuteMode] = useState<CommuteMode>('transit');
  const [occasion, setOccasion] = useState<string>('日常');
  const [suggestions, setSuggestions] = useState<OutfitSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggedIndex, setLoggedIndex] = useState<number | null>(null);

  const garmentMap = useMemo(() => {
    const map = new Map<string, Garment>();
    for (const g of garments) map.set(g.id, g);
    return map;
  }, [garments]);

  useEffect(() => {
    getStoredCommuteMode().then((saved) => {
      if (saved) setCommuteMode(saved);
    });
    fetchTodayWeather()
      .then(setWeather)
      .catch(() => {
        setWeather({
          city: 'TAIPEI',
          temp: 22,
          apparentTemp: 22,
          tempMin: 19,
          tempMax: 25,
          windSpeed: 12,
          rainProb: 15,
          conditionLabel: '多雲',
          fetchedAt: Date.now(),
        });
      });
  }, []);

  const handleToggleCommute = (mode: CommuteMode) => {
    setCommuteMode(mode);
    setStoredCommuteMode(mode);
  };

  const weatherEyebrow = weather
    ? `${weather.city} · ${weather.temp}°C · WIND ${weather.windSpeed}KM/H · ${weather.rainProb}% RAIN`
    : 'LOADING WEATHER...';

  const dressingAdvice = weather
    ? getDressingAdvice(weather, commuteMode)
    : '正在取得今日即時氣溫與穿衣提點...';

  const handleGenerate = async () => {
    if (garments.length < 2) {
      setError('衣櫃至少需要 2 件單品才能產生穿搭建議。');
      return;
    }
    setLoading(true);
    setError(null);
    setLoggedIndex(null);

    try {
      const recentIds = Array.from(
        new Set(recentLogs.slice(0, 3).flatMap((l) => l.garment_ids))
      );
      const summary = weather
        ? `${weather.city} ${weather.temp}°C (體感 ${weather.apparentTemp}°C, ${weather.conditionLabel}, 風速 ${weather.windSpeed}km/h, 降雨機率 ${weather.rainProb}%)`
        : '22°C 多雲舒適';

      const { outfits } = await api.recommendOutfits({
        weatherSummary: summary,
        commuteMode,
        occasion,
        lockedGarmentId: lockedGarment?.id,
        compactCloset: buildCompactCloset(garments),
        recentGarmentIds: recentIds,
      });
      setSuggestions(outfits || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '無法產生穿搭建議');
    } finally {
      setLoading(false);
    }
  };

  const handleLogOutfit = async (outfit: OutfitSuggestion, idx: number) => {
    const validIds = outfit.garmentIds.filter((id) => garmentMap.has(id));
    if (validIds.length === 0) return;

    try {
      const summary = weather
        ? `${weather.city} ${weather.temp}°C ${weather.conditionLabel}`
        : undefined;
      const { log } = await api.createOutfitLog({
        garmentIds: validIds,
        occasion,
        weatherSummary: summary,
        memo: outfit.title,
      });
      await upsertCachedOutfitLog(log);
      onLoggedOotd(log, validIds);
      setLoggedIndex(idx);
    } catch (err) {
      alert(err instanceof Error ? err.message : '紀錄 OOTD 失敗');
    }
  };

  return (
    <div className="pt-safe pb-32 max-w-lg mx-auto">
      <header className="px-5 pt-4 pb-3">
        <p className="font-mono-label text-[11px] text-[#8a2233] mb-1">
          {weatherEyebrow}
        </p>
        <h1 className="font-editorial text-[32px] leading-none text-[#17161a]">
          Today&apos;s Edit
        </h1>
      </header>

      {/* Weather & Commute Rule Card (0 LLM) */}
      <section className="px-5 mb-4">
        <div className="embedded-card rounded-xl p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="font-mono-label text-[10px] text-[#6b6a72]">
              COMMUTE &amp; WEATHER INDEX
            </span>

            <div className="inline-flex rounded-lg bg-[#f5f4f2] p-0.5 border border-[#e3e1dd]">
              <button
                type="button"
                onClick={() => handleToggleCommute('scooter')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors ${
                  commuteMode === 'scooter'
                    ? 'bg-[#ffffff] text-[#8a2233] shadow-xs'
                    : 'text-[#6b6a72]'
                }`}
              >
                <Bike className="w-3.5 h-3.5" />
                <span>騎機車</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleCommute('transit')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-colors ${
                  commuteMode === 'transit'
                    ? 'bg-[#ffffff] text-[#8a2233] shadow-xs'
                    : 'text-[#6b6a72]'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>不騎車</span>
              </button>
            </div>
          </div>

          <p className="text-[13px] text-[#17161a] leading-relaxed">
            {dressingAdvice}
          </p>
        </div>
      </section>

      {/* Occasion & Locked Item Controls */}
      <section className="px-5 space-y-3 mb-5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {OCCASIONS.map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                occasion === occ
                  ? 'bg-[#17161a] text-white'
                  : 'bg-[#ededeb] text-[#17161a]'
              }`}
            >
              {occ}
            </button>
          ))}
        </div>

        {lockedGarment && (
          <div className="embedded-card rounded-xl p-2.5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-lg bg-[#f9f8f6] p-1 shrink-0 flex items-center justify-center">
              <img
                src={lockedGarment.thumb_url || lockedGarment.image_url}
                alt={lockedGarment.name}
                className="w-full h-full object-contain"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-mono-label text-[10px] text-[#8a2233] flex items-center gap-1">
                <Lock className="w-3 h-3" />
                LOCKED ITEM
              </p>
              <p className="text-xs font-medium text-[#17161a] truncate">
                {lockedGarment.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onClearLockedGarment}
              aria-label="取消鎖定"
              className="p-1.5 text-[#6b6a72]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={handleGenerate}
          className="w-full h-11 rounded-lg bg-[#8a2233] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform disabled:opacity-60"
        >
          {loading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>造型師搭配中...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>
                {suggestions.length > 0 ? '重新推薦 3 套穿搭' : '生成今日 3 套穿搭'}
              </span>
            </>
          )}
        </button>

        {error && (
          <p className="text-xs text-[#8a2233] bg-[#8a2233]/10 p-3 rounded-lg">
            {error}
          </p>
        )}
      </section>

      {/* Horizontal Snap Carousel of 3 Outfits */}
      {suggestions.length > 0 && (
        <section>
          <div className="px-5 mb-2 flex items-center justify-between">
            <p className="font-mono-label text-[10px] text-[#6b6a72]">
              CURATED LOOKS · SWIPE ({suggestions.length})
            </p>
          </div>

          <div className="snap-carousel gap-4 px-5 pb-4">
            {suggestions.map((outfit, idx) => {
              const items = outfit.garmentIds
                .map((id) => garmentMap.get(id))
                .filter((g): g is Garment => Boolean(g));
              const isLogged = loggedIndex === idx;

              return (
                <article
                  key={idx}
                  className="w-[84vw] max-w-[360px] embedded-card rounded-xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div>
                        <p className="font-mono-label text-[10px] text-[#8a2233]">
                          LOOK 0{idx + 1} · {occasion}
                        </p>
                        <h3 className="font-editorial text-xl text-[#17161a] mt-0.5">
                          {outfit.title}
                        </h3>
                      </div>
                    </div>

                    {/* Garment Collage Grid */}
                    <div className="grid grid-cols-2 gap-2 mb-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="relative rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] p-2"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectGarment(item)}
                            className="w-full aspect-square flex items-center justify-center"
                          >
                            <img
                              src={item.thumb_url || item.image_url}
                              alt={item.name}
                              className="w-full h-full object-contain"
                            />
                          </button>
                          <div className="mt-1 flex items-center justify-between gap-1">
                            <span className="text-[11px] text-[#17161a] truncate">
                              {item.name}
                            </span>
                            <button
                              type="button"
                              title="鎖定此單品重配"
                              onClick={() => onLockGarment(item)}
                              className="p-1 text-[#6b6a72] hover:text-[#8a2233] shrink-0"
                            >
                              <Lock className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <p className="text-xs text-[#6b6a72] leading-relaxed mb-3">
                      {outfit.reasoning}
                    </p>

                    {outfit.tags?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {outfit.tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded-md bg-[#ededeb] text-[11px] text-[#17161a]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isLogged}
                    onClick={() => handleLogOutfit(outfit, idx)}
                    className={`w-full h-10 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-colors ${
                      isLogged
                        ? 'bg-[#ededeb] text-[#17161a]'
                        : 'bg-[#17161a] text-white active:scale-[0.98]'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>{isLogged ? '已紀錄為今日 OOTD' : '今日穿這套'}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
