import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Camera, ImagePlus } from 'lucide-react';
import type { Garment, GarmentMatch } from '../types/closet';
import { compressToWebP } from '../lib/imageProcessor';
import { computeClipEmbedding } from '../lib/clipEmbedding';
import { api } from '../lib/api';
import { BottomSheet } from './BottomSheet';

interface SimilarSearchSheetProps {
  open: boolean;
  sourceGarment: Garment | null;
  onClose: () => void;
  onSelectMatch: (garment: Garment) => void;
}

export function SimilarSearchSheet({
  open,
  sourceGarment,
  onClose,
  onSelectMatch,
}: SimilarSearchSheetProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [matches, setMatches] = useState<GarmentMatch[]>([]);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    if (!open) {
      setMatches([]);
      setSearched(false);
      setError(null);
      setPreviewUrl(null);
      return;
    }

    if (sourceGarment) {
      setPreviewUrl(sourceGarment.image_url);
      setLoading(true);
      setStatusText('比對衣櫃向量索引中（0 LLM 消耗）...');
      api
        .findSimilarGarments({ garmentId: sourceGarment.id, limit: 5 })
        .then((res) => {
          setMatches(res.matches || []);
          setSearched(true);
        })
        .catch((err) => {
          setError(err instanceof Error ? err.message : '搜尋失敗');
        })
        .finally(() => setLoading(false));
    }
  }, [open, sourceGarment]);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setLoading(true);
    setError(null);
    setSearched(false);

    try {
      setStatusText('壓縮參考圖片...');
      const { dataUrl } = await compressToWebP(file, 512, 0.82);
      setPreviewUrl(dataUrl);

      setStatusText('瀏覽器本地計算 CLIP 特徵向量...');
      const embedding = await computeClipEmbedding(dataUrl);

      setStatusText('比對衣櫃相似款（pgvector）...');
      const res = await api.findSimilarGarments({ embedding, limit: 5 });
      setMatches(res.matches || []);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : '相似搜尋失敗');
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      eyebrow="VISUAL SIMILARITY · 0 LLM"
      title="找衣櫃相似款"
    >
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFile}
        className="hidden"
      />
      <input
        ref={albumRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />

      {!sourceGarment && !loading && !searched && (
        <div className="space-y-3 py-2">
          <p className="text-sm text-[#6b6a72] leading-relaxed mb-4">
            逛街看到喜歡的單品？拍下來立即比對自己衣櫃中最相似的 Top 5，避免重複購買。全程本地運算＋向量檢索，不消耗 LLM 額度。
          </p>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            className="w-full h-14 rounded-xl bg-[#8a2233] text-white font-medium text-sm flex items-center justify-center gap-2.5"
          >
            <Camera className="w-5 h-5" />
            <span>拍攝參考單品</span>
          </button>
          <button
            type="button"
            onClick={() => albumRef.current?.click()}
            className="w-full h-14 rounded-xl embedded-card text-[#17161a] font-medium text-sm flex items-center justify-center gap-2.5"
          >
            <ImagePlus className="w-5 h-5 text-[#8a2233]" />
            <span>從相簿選取參考圖</span>
          </button>
        </div>
      )}

      {loading && (
        <div className="py-10 flex flex-col items-center justify-center text-center">
          <div className="w-10 h-10 rounded-full border-2 border-[#e3e1dd] border-t-[#8a2233] animate-spin mb-3" />
          <p className="text-sm font-medium text-[#17161a]">{statusText}</p>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-[#8a2233]/10 text-xs text-[#8a2233] mb-3">
          {error}
        </div>
      )}

      {searched && !loading && (
        <div className="space-y-4">
          {previewUrl && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#f9f8f6] border border-[#e3e1dd]">
              <img
                src={previewUrl}
                alt="參考單品"
                className="w-16 h-16 object-contain rounded-lg bg-white p-1"
              />
              <div>
                <p className="font-mono-label text-[10px] text-[#8a2233]">
                  REFERENCE ITEM
                </p>
                <p className="text-sm font-medium text-[#17161a]">
                  {sourceGarment ? sourceGarment.name : '參考照片'}
                </p>
              </div>
            </div>
          )}

          {matches.length === 0 ? (
            <p className="text-sm text-[#6b6a72] text-center py-6">
              目前衣櫃尚無足夠的向量資料可供比對。
            </p>
          ) : (
            <div className="space-y-2.5">
              <p className="font-mono-label text-[10px] text-[#6b6a72]">
                TOP {matches.length} MATCHES IN YOUR CLOSET
              </p>
              {matches.map((m) => {
                const pct = Math.max(0, Math.min(100, Math.round(m.similarity * 100)));
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectMatch(m);
                    }}
                    className="w-full embedded-card rounded-xl p-2.5 flex items-center gap-3 text-left active:scale-[0.98] transition-transform"
                  >
                    <div className="w-16 h-16 rounded-lg bg-[#f9f8f6] p-1.5 shrink-0 flex items-center justify-center">
                      <img
                        src={m.thumb_url || m.image_url}
                        alt={m.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-mono-label text-[11px] text-[#8a2233] font-bold">
                        {pct}% MATCH
                      </p>
                      <p className="text-sm font-medium text-[#17161a] truncate">
                        {m.name}
                      </p>
                      <p className="text-xs text-[#6b6a72] truncate">
                        {m.category} · 穿過 {m.wear_count} 次
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </BottomSheet>
  );
}
