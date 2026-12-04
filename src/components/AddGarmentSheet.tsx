import { useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus, Layers, Sparkles } from 'lucide-react';
import {
  GARMENT_CATEGORIES,
  OCCASIONS,
  SEASONS,
  type Garment,
  type GarmentCategory,
  type GarmentColor,
} from '../types/closet';
import {
  compressToWebP,
  extractDominantColors,
  normalizeStudioGarment,
  removeGarmentBackground,
} from '../lib/imageProcessor';
import { computeClipEmbedding } from '../lib/clipEmbedding';
import { api } from '../lib/api';
import { upsertCachedGarment } from '../lib/db';
import { BottomSheet } from './BottomSheet';

interface AddGarmentSheetProps {
  open: boolean;
  onClose: () => void;
  onCreated: (garment: Garment) => void;
}

type Stage = 'pick' | 'processing' | 'review';

export function AddGarmentSheet({
  open,
  onClose,
  onCreated,
}: AddGarmentSheetProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const albumInputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>('pick');
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Processed images (cutout vs original)
  const [cutoutMain, setCutoutMain] = useState('');
  const [cutoutThumb, setCutoutThumb] = useState('');
  const [origMain, setOrigMain] = useState('');
  const [origThumb, setOrigThumb] = useState('');
  const [useCutout, setUseCutout] = useState(true);
  const [embedding, setEmbedding] = useState<number[] | null>(null);

  // Editable form fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<GarmentCategory>('上衣');
  const [subCategory, setSubCategory] = useState('');
  const [colors, setColors] = useState<GarmentColor[]>([]);
  const [seasons, setSeasons] = useState<string[]>([]);
  const [styles, setStyles] = useState<string[]>([]);
  const [occasions, setOccasions] = useState<string[]>([]);
  const [material, setMaterial] = useState('');
  const [brand, setBrand] = useState('');
  const [notes, setNotes] = useState('');

  const resetAll = () => {
    setStage('pick');
    setStatusText('');
    setError(null);
    setSaving(false);
    setCutoutMain('');
    setCutoutThumb('');
    setOrigMain('');
    setOrigThumb('');
    setUseCutout(true);
    setEmbedding(null);
    setName('');
    setCategory('上衣');
    setSubCategory('');
    setColors([]);
    setSeasons([]);
    setStyles([]);
    setOccasions([]);
    setMaterial('');
    setBrand('');
    setNotes('');
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setStage('processing');
    setError(null);

    try {
      // 1. Always prepare original compressed WebP as fallback/toggle
      setStatusText('壓縮圖片中...');
      const origMainRes = await compressToWebP(file, 800, 0.85);
      const origThumbRes = await compressToWebP(file, 320, 0.8);
      setOrigMain(origMainRes.dataUrl);
      setOrigThumb(origThumbRes.dataUrl);

      // 2. Local background removal
      let activeBlob: Blob = file;
      let cutoutSuccess = false;
      try {
        setStatusText('去背中...（瀏覽器本地運算）');
        activeBlob = await removeGarmentBackground(file, (pct) => {
          if (pct > 0) setStatusText(`去背中... ${pct}%`);
        });
        cutoutSuccess = true;
      } catch (bgErr) {
        console.warn('Background removal failed, falling back to original:', bgErr);
      }

      // 3. Studio normalize cutout (auto-trim, white-balance, 4:5 framing) & extract dominant colors
      setStatusText('棚拍標準化與取色中...');
      const mainRes = cutoutSuccess
        ? await normalizeStudioGarment(activeBlob, 640, 0.86)
        : origMainRes;
      const thumbRes = cutoutSuccess
        ? await normalizeStudioGarment(activeBlob, 256, 0.82)
        : origThumbRes;

      setCutoutMain(mainRes.dataUrl);
      setCutoutThumb(thumbRes.dataUrl);
      setUseCutout(cutoutSuccess);

      const detectedColors = extractDominantColors(mainRes.canvas, 2);
      setColors(detectedColors);

      // 4. Local CLIP embedding + Vision LLM tagging in parallel
      setStatusText('提取視覺特徵與 AI 建檔中...');
      const [vecResult, aiResult] = await Promise.allSettled([
        computeClipEmbedding(mainRes.dataUrl),
        api.tagGarmentWithAI(mainRes.dataUrl, 'image/webp'),
      ]);

      if (vecResult.status === 'fulfilled') {
        setEmbedding(vecResult.value);
      } else {
        console.warn('CLIP embedding failed:', vecResult.reason);
      }

      if (aiResult.status === 'fulfilled') {
        const t = aiResult.value.tags;
        setName(t.name || '未命名單品');
        setCategory(
          GARMENT_CATEGORIES.includes(t.category) ? t.category : '上衣'
        );
        setSubCategory(t.subCategory || '');
        setSeasons(Array.isArray(t.seasons) ? t.seasons : []);
        setStyles(Array.isArray(t.styles) ? t.styles : []);
        setOccasions(Array.isArray(t.occasions) ? t.occasions : []);
        setMaterial(t.material || '');
        setNotes(t.notes || '');
      } else {
        setName('新衣物單品');
        setError('AI 自動標註暫時無法連線，請手動填寫標籤後儲存。');
      }

      setStage('review');
    } catch (err) {
      setError(err instanceof Error ? err.message : '圖片處理失敗');
      setStage('pick');
    }
  };

  const toggleItem = (arr: string[], val: string, setter: (v: string[]) => void) => {
    setter(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const imageBase64 = useCutout ? cutoutMain : origMain;
      const thumbBase64 = useCutout ? cutoutThumb : origThumb;

      const { garment } = await api.createGarment({
        name: name.trim(),
        category,
        subCategory: subCategory.trim() || undefined,
        colors,
        seasons,
        styles,
        occasions,
        material: material.trim() || undefined,
        brand: brand.trim() || undefined,
        notes: notes.trim() || undefined,
        imageBase64,
        thumbBase64,
        embedding,
      });

      await upsertCachedGarment(garment);
      onCreated(garment);
      handleClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '儲存失敗');
    } finally {
      setSaving(false);
    }
  };

  const previewUrl = useCutout ? cutoutMain : origMain;

  return (
    <BottomSheet
      open={open}
      onClose={handleClose}
      eyebrow="NEW ARRIVAL · ARCHIVE"
      title={
        stage === 'pick'
          ? '新增衣物入庫'
          : stage === 'processing'
            ? '正在處理衣物...'
            : '確認入庫標籤'
      }
    >
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileSelected}
        className="hidden"
      />
      <input
        ref={albumInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelected}
        className="hidden"
      />

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[#8a2233]/10 border border-[#8a2233]/25 text-xs text-[#8a2233]">
          {error}
        </div>
      )}

      {stage === 'pick' && (
        <div className="space-y-3 py-2">
          <p className="text-sm text-[#6b6a72] leading-relaxed mb-4">
            瀏覽器會先於本地自動去背、壓縮 WebP 並提取色系，再由 AI 產生結構化標籤。
          </p>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="w-full h-14 rounded-xl bg-[#8a2233] text-white font-medium text-sm flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform"
          >
            <Camera className="w-5 h-5" />
            <span>立即拍照入庫</span>
          </button>

          <button
            type="button"
            onClick={() => albumInputRef.current?.click()}
            className="w-full h-14 rounded-xl embedded-card text-[#17161a] font-medium text-sm flex items-center justify-center gap-2.5 active:scale-[0.98] transition-transform"
          >
            <ImagePlus className="w-5 h-5 text-[#8a2233]" />
            <span>從相簿選取照片</span>
          </button>
        </div>
      )}

      {stage === 'processing' && (
        <div className="py-12 flex flex-col items-center justify-center text-center">
          <div className="w-12 h-12 rounded-full border-2 border-[#e3e1dd] border-t-[#8a2233] animate-spin mb-4" />
          <p className="font-mono-label text-[11px] text-[#8a2233] mb-1">
            LOCAL PROCESSING + AI
          </p>
          <p className="text-sm font-medium text-[#17161a]">{statusText}</p>
        </div>
      )}

      {stage === 'review' && (
        <div className="space-y-4">
          {/* Image Preview + Toggle Cutout/Original */}
          <div className="relative aspect-[4/3] w-full rounded-xl bg-[#f9f8f6] border border-[#e3e1dd] flex items-center justify-center p-4">
            <img
              src={previewUrl}
              alt="預覽"
              className="w-full h-full object-contain"
            />
            {cutoutMain && origMain && cutoutMain !== origMain && (
              <button
                type="button"
                onClick={() => setUseCutout((v) => !v)}
                className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg embedded-float text-[11px] font-medium text-[#17161a] flex items-center gap-1.5"
              >
                <Layers className="w-3.5 h-3.5 text-[#8a2233]" />
                <span>{useCutout ? '切換為原圖' : '切換為去背圖'}</span>
              </button>
            )}
          </div>

          {/* Detected Colors */}
          {colors.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-[#6b6a72]">本地取色：</span>
              {colors.map((c) => (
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
              {embedding && (
                <span className="ml-auto font-mono-label text-[10px] text-[#6b6a72]">
                  512D VECTOR READY
                </span>
              )}
            </div>
          )}

          {/* Editable Form */}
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
                placeholder="例如：牛津襯衫"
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
              <label className="block text-xs text-[#6b6a72] mb-1">品牌（選填）</label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-[#e3e1dd] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#6b6a72] mb-1">特徵備註</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#e3e1dd] text-sm"
            />
          </div>

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={resetAll}
              className="h-11 px-4 rounded-lg bg-[#ededeb] text-[#17161a] text-sm font-medium"
            >
              重拍
            </button>
            <button
              type="button"
              disabled={saving || !name.trim()}
              onClick={handleSave}
              className="flex-1 h-11 rounded-lg bg-[#8a2233] text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{saving ? '儲存至衣櫃...' : '確認入庫'}</span>
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
