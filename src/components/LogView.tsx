import { useMemo, useState } from 'react';
import { Check, Download, Plus } from 'lucide-react';
import type { Garment, OutfitLog } from '../types/closet';
import { api } from '../lib/api';
import { upsertCachedOutfitLog } from '../lib/db';
import { BottomSheet } from './BottomSheet';

interface LogViewProps {
  garments: Garment[];
  logs: OutfitLog[];
  onSelectGarment: (g: Garment) => void;
  onLoggedOotd: (log: OutfitLog, garmentIds: string[]) => void;
}

export function LogView({
  garments,
  logs,
  onSelectGarment,
  onLoggedOotd,
}: LogViewProps) {
  const [manualOpen, setManualOpen] = useState(false);
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [memo, setMemo] = useState('');
  const [saving, setSaving] = useState(false);

  const garmentMap = useMemo(() => {
    const map = new Map<string, Garment>();
    for (const g of garments) map.set(g.id, g);
    return map;
  }, [garments]);

  const topWorn = useMemo(() => {
    return [...garments]
      .filter((g) => g.wear_count > 0)
      .sort((a, b) => b.wear_count - a.wear_count)
      .slice(0, 5);
  }, [garments]);

  const sleepingItems = useMemo(() => {
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;
    return garments
      .filter((g) => {
        if (!g.last_worn_at) {
          return new Date(g.created_at).getTime() < ninetyDaysAgo;
        }
        return new Date(g.last_worn_at).getTime() < ninetyDaysAgo;
      })
      .slice(0, 6);
  }, [garments]);

  const togglePick = (id: string) => {
    setPickedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveManual = async () => {
    if (pickedIds.length === 0) return;
    setSaving(true);
    try {
      const { log } = await api.createOutfitLog({
        garmentIds: pickedIds,
        memo: memo.trim() || undefined,
      });
      await upsertCachedOutfitLog(log);
      onLoggedOotd(log, pickedIds);
      setPickedIds([]);
      setMemo('');
      setManualOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : '紀錄失敗');
    } finally {
      setSaving(false);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      garments,
      outfitLogs: logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-closet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pt-safe pb-32 max-w-lg mx-auto">
      <header className="px-5 pt-4 pb-3 flex items-end justify-between">
        <div>
          <p className="font-mono-label text-[11px] text-[#8a2233] mb-1">
            {logs.length} OOTD LOGS · ARCHIVE
          </p>
          <h1 className="font-editorial text-[32px] leading-none text-[#17161a]">
            Outfit Log
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            aria-label="匯出 JSON 備份"
            className="w-9 h-9 rounded-lg embedded-card flex items-center justify-center text-[#17161a]"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setManualOpen(true)}
            className="h-9 px-3 rounded-lg bg-[#8a2233] text-white text-xs font-medium flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>記今日 OOTD</span>
          </button>
        </div>
      </header>

      <main className="px-5 space-y-6 mt-2">
        {/* Recent OOTD Feed */}
        <section>
          <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2.5">
            RECENT OOTD HISTORY
          </p>

          {logs.length === 0 ? (
            <div className="embedded-card rounded-xl p-6 text-center">
              <p className="text-sm text-[#6b6a72]">
                尚無穿搭紀錄。可在「穿搭」分頁一鍵紀錄，或點擊右上角手動新增。
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.slice(0, 15).map((log) => {
                const items = log.garment_ids
                  .map((id) => garmentMap.get(id))
                  .filter((g): g is Garment => Boolean(g));
                return (
                  <div key={log.id} className="embedded-card rounded-xl p-3.5">
                    <div className="flex items-center justify-between mb-2.5">
                      <span className="font-mono-label text-[11px] text-[#8a2233] font-bold">
                        {log.worn_date.replace(/-/g, '.')}
                      </span>
                      <span className="text-[11px] text-[#6b6a72]">
                        {[log.occasion, log.weather_summary]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                      {items.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectGarment(item)}
                          className="w-16 h-16 rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] p-1.5 shrink-0"
                        >
                          <img
                            src={item.thumb_url || item.image_url}
                            alt={item.name}
                            className="w-full h-full object-contain"
                          />
                        </button>
                      ))}
                    </div>

                    {log.memo && (
                      <p className="text-xs text-[#6b6a72] mt-2">{log.memo}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Top 5 Most Worn */}
        {topWorn.length > 0 && (
          <section>
            <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2.5">
              MOST WORN TOP 5
            </p>
            <div className="embedded-card rounded-xl divide-y divide-[#e3e1dd]">
              {topWorn.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectGarment(item)}
                  className="w-full p-3 flex items-center gap-3 text-left"
                >
                  <div className="w-11 h-11 rounded-lg bg-[#f9f8f6] p-1 shrink-0">
                    <img
                      src={item.thumb_url || item.image_url}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[#17161a] truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#6b6a72]">{item.category}</p>
                  </div>
                  <span className="font-mono-label text-xs text-[#8a2233] font-bold">
                    {item.wear_count}×
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* 90-day Sleeping Items */}
        {sleepingItems.length > 0 && (
          <section>
            <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2.5">
              UNWORN 90+ DAYS
            </p>
            <div className="grid grid-cols-3 gap-2.5">
              {sleepingItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectGarment(item)}
                  className="embedded-card rounded-xl p-2 text-left"
                >
                  <div className="aspect-square rounded-lg bg-[#f9f8f6] p-1.5">
                    <img
                      src={item.thumb_url || item.image_url}
                      alt={item.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#17161a] truncate mt-1.5">
                    {item.name}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Manual OOTD Picker */}
      <BottomSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        eyebrow="MANUAL LOG"
        title="記錄今日穿搭"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6b6a72]">
            勾選今天穿的單品（已選 {pickedIds.length} 件）：
          </p>

          <div className="grid grid-cols-3 gap-2 max-h-[45dvh] overflow-y-auto py-1">
            {garments.map((g) => {
              const selected = pickedIds.includes(g.id);
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => togglePick(g.id)}
                  className={`relative rounded-xl p-1.5 border text-left transition-colors ${
                    selected
                      ? 'border-[#8a2233] bg-[#8a2233]/5'
                      : 'border-[#e3e1dd] bg-white'
                  }`}
                >
                  <div className="aspect-square rounded-lg bg-[#f9f8f6] p-1">
                    <img
                      src={g.thumb_url || g.image_url}
                      alt={g.name}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <p className="text-[11px] truncate mt-1 text-[#17161a]">
                    {g.name}
                  </p>
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#8a2233] text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="備註（例如：週五微涼上班日）"
            className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
          />

          <button
            type="button"
            disabled={saving || pickedIds.length === 0}
            onClick={handleSaveManual}
            className="w-full h-11 rounded-lg bg-[#8a2233] text-white text-sm font-medium disabled:opacity-45"
          >
            {saving ? '儲存中...' : '確認紀錄 OOTD'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
