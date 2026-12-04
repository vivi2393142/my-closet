import { useMemo, useState } from 'react';
import {
  Grid2x2,
  Grid3x3,
  MessageSquareText,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  SEASONS,
  type Garment,
  type GarmentCategory,
} from '../types/closet';
import { BottomSheet } from './BottomSheet';

type SortOption = 'newest' | 'most_worn' | 'least_recent';

interface ClosetViewProps {
  garments: Garment[];
  loading: boolean;
  onSelectGarment: (garment: Garment) => void;
  onOpenStylist: () => void;
  onOpenAdd: () => void;
}

export function ClosetView({
  garments,
  loading,
  onSelectGarment,
  onOpenStylist,
  onOpenAdd,
}: ClosetViewProps) {
  const [activeCategory, setActiveCategory] = useState<'全部' | GarmentCategory>('全部');
  const [searchQuery, setSearchQuery] = useState('');
  const [columns, setColumns] = useState<2 | 3>(2);
  const [filterOpen, setFilterOpen] = useState(false);

  const [selectedSeason, setSelectedSeason] = useState<string | null>(null);
  const [selectedOccasion, setSelectedOccasion] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of garments) {
      for (const c of g.colors || []) {
        if (c.name && !map.has(c.name)) {
          map.set(c.name, c.hex);
        }
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [garments]);

  const activeFilterCount =
    (selectedSeason ? 1 : 0) +
    (selectedOccasion ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const filteredGarments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = garments.filter((g) => {
      if (activeCategory !== '全部' && g.category !== activeCategory) return false;
      if (selectedSeason && !(g.seasons || []).includes(selectedSeason)) return false;
      if (selectedOccasion && !(g.occasions || []).includes(selectedOccasion))
        return false;
      if (
        selectedColor &&
        !(g.colors || []).some((c) => c.name === selectedColor)
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          g.name,
          g.category,
          g.sub_category,
          g.material,
          g.brand,
          g.notes,
          ...(g.seasons || []),
          ...(g.styles || []),
          ...(g.occasions || []),
          ...(g.colors || []).map((c) => c.name),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'most_worn') {
      return [...list].sort((a, b) => (b.wear_count || 0) - (a.wear_count || 0));
    }
    if (sortBy === 'least_recent') {
      return [...list].sort((a, b) => {
        const ta = a.last_worn_at ? new Date(a.last_worn_at).getTime() : 0;
        const tb = b.last_worn_at ? new Date(b.last_worn_at).getTime() : 0;
        return ta - tb;
      });
    }
    return list;
  }, [
    garments,
    activeCategory,
    searchQuery,
    selectedSeason,
    selectedOccasion,
    selectedColor,
    sortBy,
  ]);

  const clearFilters = () => {
    setSelectedSeason(null);
    setSelectedOccasion(null);
    setSelectedColor(null);
    setSortBy('newest');
  };

  return (
    <div className="pt-safe pb-32 max-w-lg mx-auto">
      {/* Editorial Header */}
      <header className="px-5 pt-4 pb-3">
        <div className="flex items-end justify-between">
          <div>
            <p className="font-mono-label text-[11px] text-[#8a2233] mb-1">
              {garments.length} ITEMS · CLOSET
            </p>
            <h1 className="font-editorial text-[32px] leading-none text-[#17161a]">
              My Closet
            </h1>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setColumns((c) => (c === 2 ? 3 : 2))}
              aria-label="切換網格欄數"
              className="w-9 h-9 rounded-lg embedded-card flex items-center justify-center text-[#17161a] active:scale-95 transition-transform"
            >
              {columns === 2 ? (
                <Grid3x3 className="w-4 h-4" />
              ) : (
                <Grid2x2 className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label="進階篩選"
              className="relative w-9 h-9 rounded-lg embedded-card flex items-center justify-center text-[#17161a] active:scale-95 transition-transform"
            >
              <SlidersHorizontal className="w-4 h-4" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#8a2233] text-white text-[10px] font-mono flex items-center justify-center">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Search + AI Stylist Trigger */}
        <div className="mt-4 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6b6a72] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜尋單品、顏色、材質或場合..."
              className="w-full h-10 pl-9 pr-8 rounded-lg bg-[#ffffff] border border-[#e3e1dd] text-sm text-[#17161a] placeholder:text-[#6b6a72]/75 focus:outline-none focus:border-[#8a2233]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="清除搜尋"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b6a72]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenStylist}
            aria-label="詢問 AI 造型師"
            className="h-10 px-3 rounded-lg embedded-card flex items-center gap-1.5 text-xs font-medium text-[#17161a] active:scale-95 transition-transform shrink-0"
          >
            <MessageSquareText className="w-4 h-4 text-[#8a2233]" />
            <span>AI 找衣</span>
          </button>
        </div>
      </header>

      {/* Horizontal Category Tabs */}
      <div className="border-b border-[#e3e1dd] px-5">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar">
          {(['全部', ...GARMENT_CATEGORIES] as const).map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`relative py-2.5 text-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#17161a] font-medium'
                    : 'text-[#6b6a72] hover:text-[#17161a]'
                }`}
              >
                {cat}
                {active && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#8a2233]" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lookbook Grid */}
      <main className="px-5 pt-4">
        {loading && garments.length === 0 ? (
          <div
            className={`grid gap-3 ${
              columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="embedded-card rounded-xl p-2 animate-pulse"
              >
                <div className="aspect-[4/5] rounded-lg bg-[#ededeb]" />
                <div className="h-3.5 w-3/4 bg-[#ededeb] rounded mt-2.5" />
                <div className="h-2.5 w-1/2 bg-[#ededeb] rounded mt-1.5" />
              </div>
            ))}
          </div>
        ) : filteredGarments.length === 0 ? (
          <div className="embedded-card rounded-xl p-8 text-center mt-4">
            <p className="font-mono-label text-[10px] text-[#8a2233] mb-1.5">
              EMPTY ARCHIVE
            </p>
            <h2 className="font-editorial text-xl text-[#17161a] mb-2">
              {garments.length === 0 ? '衣櫃目前還是空的' : '沒有符合條件的單品'}
            </h2>
            <p className="text-sm text-[#6b6a72] mb-5">
              {garments.length === 0
                ? '點擊右下角「+」拍下第一件衣服，瀏覽器會自動去背並建立你的數位 Lookbook。'
                : '試著調整分類或清除篩選條件。'}
            </p>
            {garments.length === 0 ? (
              <button
                type="button"
                onClick={onOpenAdd}
                className="px-5 h-10 rounded-lg bg-[#8a2233] text-white text-sm font-medium active:scale-95 transition-transform"
              >
                拍照入庫第一件
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('全部');
                  setSearchQuery('');
                  clearFilters();
                }}
                className="px-4 h-9 rounded-lg bg-[#ededeb] text-[#17161a] text-xs font-medium"
              >
                重設所有篩選
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              columns === 2 ? 'grid-cols-2' : 'grid-cols-3'
            }`}
          >
            {filteredGarments.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectGarment(item)}
                className="embedded-card rounded-xl p-2 text-left active:scale-[0.98] transition-transform"
              >
                <div className="aspect-[4/5] w-full rounded-lg bg-[#f9f8f6] overflow-hidden flex items-center justify-center p-2">
                  <img
                    src={item.thumb_url || item.image_url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="pt-2 px-0.5">
                  <p className="text-[13px] font-medium text-[#17161a] truncate">
                    {item.name}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[11px] text-[#6b6a72] truncate">
                      {item.sub_category || item.category}
                    </span>
                    <span className="font-mono-label text-[10px] text-[#6b6a72] shrink-0">
                      {item.wear_count}×
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {/* Multi-criteria Filter Bottom Sheet */}
      <BottomSheet
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        eyebrow="FILTER & SORT"
        title="篩選與排序"
      >
        <div className="space-y-5">
          <div>
            <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2">
              SORT BY
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'newest', label: '最近新增' },
                  { id: 'most_worn', label: '最常穿' },
                  { id: 'least_recent', label: '久未穿' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSortBy(opt.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    sortBy === opt.id
                      ? 'bg-[#8a2233] text-white'
                      : 'bg-[#ededeb] text-[#17161a]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2">
              SEASON
            </p>
            <div className="flex flex-wrap gap-2">
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() =>
                    setSelectedSeason((prev) => (prev === s ? null : s))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedSeason === s
                      ? 'bg-[#8a2233] text-white'
                      : 'bg-[#ededeb] text-[#17161a]'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2">
              OCCASION
            </p>
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() =>
                    setSelectedOccasion((prev) => (prev === o ? null : o))
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    selectedOccasion === o
                      ? 'bg-[#8a2233] text-white'
                      : 'bg-[#ededeb] text-[#17161a]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          {availableColors.length > 0 && (
            <div>
              <p className="font-mono-label text-[10px] text-[#6b6a72] mb-2">
                COLOR PALETTE
              </p>
              <div className="flex flex-wrap gap-2">
                {availableColors.map((c) => {
                  const active = selectedColor === c.name;
                  return (
                    <button
                      key={c.name}
                      type="button"
                      onClick={() =>
                        setSelectedColor((prev) =>
                          prev === c.name ? null : c.name
                        )
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 border transition-colors ${
                        active
                          ? 'border-[#8a2233] bg-[#8a2233]/10 text-[#8a2233] font-medium'
                          : 'border-[#e3e1dd] bg-[#ffffff] text-[#17161a]'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-[#17161a]/15 shrink-0"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span>{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={clearFilters}
              className="flex-1 h-10 rounded-lg bg-[#ededeb] text-[#17161a] text-sm font-medium"
            >
              重設
            </button>
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              className="flex-1 h-10 rounded-lg bg-[#8a2233] text-white text-sm font-medium"
            >
              套用 ({filteredGarments.length})
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
