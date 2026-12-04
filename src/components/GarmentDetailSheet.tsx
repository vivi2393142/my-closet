import { useEffect, useState } from 'react';
import { Edit3, Search, Sparkles, Trash2 } from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  SEASONS,
  type Garment,
  type GarmentCategory,
} from '../types/closet';
import { api } from '../lib/api';
import { deleteCachedGarment, upsertCachedGarment } from '../lib/db';
import { BottomSheet } from './BottomSheet';

interface GarmentDetailSheetProps {
  garment: Garment | null;
  onClose: () => void;
  onUpdated: (updated: Garment) => void;
  onDeleted: (id: string) => void;
  onStyleWithItem: (garment: Garment) => void;
  onFindSimilarToItem: (garment: Garment) => void;
}

export function GarmentDetailSheet({
  garment,
  onClose,
  onUpdated,
  onDeleted,
  onStyleWithItem,
  onFindSimilarToItem,
}: GarmentDetailSheetProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('上衣');
  const [subCategory, setSubCategory] = useState('');
  const [seasons, setSeasons] = useState<string[]>([]);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [material, setMaterial] = useState('');
  const [brand, setBrand] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!garment) return;
    setEditing(false);
    setName(garment.name);
    setCategory(garment.category);
    setSubCategory(garment.sub_category || '');
    setSeasons(garment.seasons || []);
    setOccasions(garment.occasions || []);
    setMaterial(garment.material || '');
    setBrand(garment.brand || '');
    setNotes(garment.notes || '');
  }, [garment]);

  if (!garment) return null;

  const toggleItem = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const { garment: updated } = await api.updateGarment(garment.id, {
        name: name.trim() || garment.name,
        category,
        subCategory: subCategory.trim() || null,
        seasons,
        occasions,
        material: material.trim() || null,
        brand: brand.trim() || null,
        notes: notes.trim() || null,
      });
      await upsertCachedGarment(updated);
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : '更新失敗');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`確定要從衣櫃刪除「${garment.name}」嗎？`)) return;
    setDeleting(true);
    try {
      await api.deleteGarment(garment.id);
      await deleteCachedGarment(garment.id);
      onDeleted(garment.id);
      onClose();
    } catch (err) {
      alert(err instanceof Error ? err.message : '刪除失敗');
    } finally {
      setDeleting(false);
    }
  };

  const lastWornLabel = garment.last_worn_at
    ? new Date(garment.last_worn_at).toISOString().slice(0, 10).replace(/-/g, '.')
    : 'NEVER';

  return (
    <BottomSheet
      open={Boolean(garment)}
      onClose={onClose}
      eyebrow={`${garment.category} · ${garment.sub_category || 'ITEM'}`}
      title={editing ? '編輯單品資訊' : garment.name}
    >
      {!editing ? (
        <div className="space-y-5">
          {/* Garment Stage */}
          <div className="aspect-[4/3] w-full rounded-xl bg-[#f9f8f6] border border-[#e3e1dd] flex items-center justify-center p-4">
            <img
              src={garment.image_url}
              alt={garment.name}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Wear Metrics */}
          <div className="flex items-center justify-between py-2.5 px-3.5 rounded-lg bg-[#f5f4f2]">
            <div>
              <p className="font-mono-label text-[10px] text-[#6b6a72]">
                WEAR COUNT
              </p>
              <p className="font-mono-label text-sm text-[#17161a] font-bold">
                WORN {garment.wear_count}×
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono-label text-[10px] text-[#6b6a72]">
                LAST WORN
              </p>
              <p className="font-mono-label text-sm text-[#17161a]">
                {lastWornLabel}
              </p>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onStyleWithItem(garment);
              }}
              className="h-11 rounded-lg bg-[#8a2233] text-white text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Sparkles className="w-4 h-4" />
              <span>以此單品配一套</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onFindSimilarToItem(garment);
              }}
              className="h-11 rounded-lg bg-[#ededeb] text-[#17161a] text-sm font-medium flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
            >
              <Search className="w-4 h-4" />
              <span>找衣櫃相似款</span>
            </button>
          </div>

          {/* Metadata Tags */}
          <div className="space-y-3 text-sm">
            {garment.colors?.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[#6b6a72] w-12">色系</span>
                {garment.colors.map((c) => (
                  <span
                    key={c.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#f9f8f6] border border-[#e3e1dd] text-xs"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-[#17161a]/15"
                      style={{ backgroundColor: c.hex }}
                    />
                    {c.name}
                  </span>
                ))}
              </div>
            )}

            {garment.seasons?.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[#6b6a72] w-12">季節</span>
                {garment.seasons.map((s) => (
                  <span
                    key={s}
                    className="px-2.5 py-1 rounded-lg bg-[#ededeb] text-xs text-[#17161a]"
                  >
                    {s}
                  </span>
                ))}
              </div>
            )}

            {garment.occasions?.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-[#6b6a72] w-12">場合</span>
                {garment.occasions.map((o) => (
                  <span
                    key={o}
                    className="px-2.5 py-1 rounded-lg bg-[#ededeb] text-xs text-[#17161a]"
                  >
                    {o}
                  </span>
                ))}
              </div>
            )}

            {(garment.material || garment.brand) && (
              <div className="flex items-center gap-4 text-xs text-[#6b6a72]">
                {garment.material && <span>材質：{garment.material}</span>}
                {garment.brand && <span>品牌：{garment.brand}</span>}
              </div>
            )}

            {garment.notes && (
              <p className="text-xs text-[#6b6a72] leading-relaxed bg-[#f9f8f6] p-3 rounded-lg border border-[#e3e1dd]">
                {garment.notes}
              </p>
            )}
          </div>

          {/* Edit / Delete */}
          <div className="pt-2 border-t border-[#e3e1dd] flex items-center justify-between">
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#17161a] py-2 px-3 rounded-lg hover:bg-[#f5f4f2]"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>編輯標籤</span>
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8a2233] py-2 px-3 rounded-lg hover:bg-[#8a2233]/10"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{deleting ? '刪除中...' : '刪除單品'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs text-[#6b6a72] mb-1">單品名稱</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6b6a72] mb-1">分類</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as GarmentCategory)}
                className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm bg-white"
              >
                {GARMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#6b6a72] mb-1">細類</label>
              <input
                type="text"
                value={subCategory}
                onChange={(e) => setSubCategory(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#6b6a72] mb-1.5">季節</label>
            <div className="flex flex-wrap gap-2">
              {SEASONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => toggleItem(seasons, s, setSeasons)}
                  className={`px-3 py-1 rounded-lg text-xs ${
                    seasons.includes(s)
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
            <label className="block text-xs text-[#6b6a72] mb-1.5">場合</label>
            <div className="flex flex-wrap gap-2">
              {OCCASIONS.map((o) => (
                <button
                  key={o}
                  type="button"
                  onClick={() => toggleItem(occasions, o, setOccasions)}
                  className={`px-3 py-1 rounded-lg text-xs ${
                    occasions.includes(o)
                      ? 'bg-[#8a2233] text-white'
                      : 'bg-[#ededeb] text-[#17161a]'
                  }`}
                >
                  {o}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#6b6a72] mb-1">材質</label>
              <input
                type="text"
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6b6a72] mb-1">品牌</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#6b6a72] mb-1">備註</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#e3e1dd] text-sm"
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="flex-1 h-10 rounded-lg bg-[#ededeb] text-[#17161a] text-sm font-medium"
            >
              取消
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="flex-1 h-10 rounded-lg bg-[#8a2233] text-white text-sm font-medium"
            >
              {saving ? '儲存中...' : '儲存變更'}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
