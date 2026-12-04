import { useState } from 'react';
import { CalendarDays, Camera, Plus, Search, Shirt, Sparkles, X } from 'lucide-react';

export type AppTab = 'closet' | 'outfits' | 'log';

interface BottomNavProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  onAddGarment: () => void;
  onFindSimilar: () => void;
}

export function BottomNav({
  activeTab,
  onTabChange,
  onAddGarment,
  onFindSimilar,
}: BottomNavProps) {
  const [fabOpen, setFabOpen] = useState(false);

  const tabs: Array<{ id: AppTab; label: string; icon: typeof Shirt }> = [
    { id: 'closet', label: '衣櫃', icon: Shirt },
    { id: 'outfits', label: '穿搭', icon: Sparkles },
    { id: 'log', label: '紀錄', icon: CalendarDays },
  ];

  return (
    <>
      {fabOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#17161a]/20 backdrop-blur-[1px]"
          onClick={() => setFabOpen(false)}
        />
      )}

      <div
        className="fixed inset-x-0 bottom-0 z-40 pointer-events-none px-4"
        style={{ paddingBottom: 'max(14px, env(safe-area-inset-bottom))' }}
      >
        <div className="max-w-lg mx-auto flex items-end justify-between gap-3">
          {/* Floating 3-Tab Capsule */}
          <nav
            aria-label="主導覽"
            className="pointer-events-auto flex-1 max-w-[280px] embedded-float rounded-full p-1.5 flex items-center justify-around"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setFabOpen(false);
                    onTabChange(tab.id);
                  }}
                  className={`flex-1 flex flex-col items-center justify-center py-1.5 rounded-full transition-colors ${
                    isActive
                      ? 'text-[#8a2233]'
                      : 'text-[#6b6a72] hover:text-[#17161a]'
                  }`}
                >
                  <Icon className="w-5 h-5" strokeWidth={isActive ? 2.1 : 1.7} />
                  <span className="text-[11px] font-medium mt-0.5 leading-none">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Quick Camera FAB */}
          <div className="pointer-events-auto relative flex flex-col items-end">
            {fabOpen && (
              <div className="mb-3 flex flex-col items-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFabOpen(false);
                    onFindSimilar();
                  }}
                  className="embedded-float rounded-lg px-3.5 py-2.5 flex items-center gap-2.5 text-sm font-medium text-[#17161a] active:scale-[0.98] transition-transform"
                >
                  <Search className="w-4 h-4 text-[#8a2233]" />
                  <span>拍一件找相似</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFabOpen(false);
                    onAddGarment();
                  }}
                  className="embedded-float rounded-lg px-3.5 py-2.5 flex items-center gap-2.5 text-sm font-medium text-[#17161a] active:scale-[0.98] transition-transform"
                >
                  <Camera className="w-4 h-4 text-[#8a2233]" />
                  <span>拍照入庫</span>
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label={fabOpen ? '關閉快捷選單' : '快速相機'}
              onClick={() => setFabOpen((prev) => !prev)}
              className="w-13 h-13 rounded-full bg-[#8a2233] text-white flex items-center justify-center shadow-lg active:scale-95 transition-transform"
            >
              {fabOpen ? (
                <X className="w-5 h-5" strokeWidth={2} />
              ) : (
                <Plus className="w-6 h-6" strokeWidth={2} />
              )}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
