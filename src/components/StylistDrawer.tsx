import { useMemo, useState, type FormEvent } from 'react';
import { Send, Sparkles } from 'lucide-react';
import type { Garment } from '../types/closet';
import { api, buildCompactCloset } from '../lib/api';
import { BottomSheet } from './BottomSheet';

interface StylistDrawerProps {
  open: boolean;
  garments: Garment[];
  onClose: () => void;
  onSelectGarment: (g: Garment) => void;
}

const EXAMPLE_QUERIES = [
  '20度微涼下雨天去約會的深色外套',
  '適合上班穿的米白色系上衣',
  '週末輕鬆散步的舒適穿搭單品',
];

export function StylistDrawer({
  open,
  garments,
  onClose,
  onSelectGarment,
}: StylistDrawerProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [reply, setReply] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const garmentMap = useMemo(() => {
    const map = new Map<string, Garment>();
    for (const g of garments) map.set(g.id, g);
    return map;
  }, [garments]);

  const matchedGarments = useMemo(
    () =>
      matchedIds
        .map((id) => garmentMap.get(id))
        .filter((g): g is Garment => Boolean(g)),
    [matchedIds, garmentMap]
  );

  const runSearch = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.conversationalSearch(
        trimmed,
        buildCompactCloset(garments)
      );
      setReply(res.reply);
      setMatchedIds(res.garmentIds || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : '搜尋失敗');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow="AI STYLIST · ASSISTANT"
      title="自然語言找衣"
    >
      <div className="space-y-4">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="描述天氣、場合或想要的風格..."
            className="flex-1 h-10 px-3.5 rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] text-sm focus:outline-none focus:border-[#8a2233]"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="w-10 h-10 rounded-lg bg-[#8a2233] text-white flex items-center justify-center disabled:opacity-45 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {!reply && !loading && (
          <div className="space-y-2">
            <p className="font-mono-label text-[10px] text-[#6b6a72]">
              SUGGESTED PROMPTS
            </p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_QUERIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setQuery(q);
                    runSearch(q);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#ededeb] text-xs text-[#17161a] text-left"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-[#6b6a72]">
            <Sparkles className="w-4 h-4 text-[#8a2233] animate-pulse" />
            <span>正在檢索您的衣櫃...</span>
          </div>
        )}

        {error && (
          <p className="text-xs text-[#8a2233] bg-[#8a2233]/10 p-3 rounded-lg">
            {error}
          </p>
        )}

        {reply && !loading && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-[#f9f8f6] border border-[#e3e1dd] text-sm text-[#17161a] leading-relaxed">
              {reply}
            </div>

            {matchedGarments.length > 0 && (
              <div className="grid grid-cols-2 gap-2.5">
                {matchedGarments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectGarment(item);
                    }}
                    className="embedded-card rounded-xl p-2 text-left"
                  >
                    <div className="aspect-[4/5] rounded-lg bg-[#f9f8f6] p-2">
                      <img
                        src={item.thumb_url || item.image_url}
                        alt={item.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <p className="text-xs font-medium text-[#17161a] truncate mt-1.5">
                      {item.name}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}
