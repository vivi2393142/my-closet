import type { GarmentColor } from '../types/closet';

const NAMED_COLORS: Array<{ name: string; rgb: [number, number, number] }> = [
  { name: '純白', rgb: [248, 248, 248] },
  { name: '米白', rgb: [238, 234, 224] },
  { name: '卡其', rgb: [195, 176, 145] },
  { name: '焦糖棕', rgb: [148, 96, 62] },
  { name: '深棕', rgb: [78, 53, 41] },
  { name: '淺灰', rgb: [192, 194, 198] },
  { name: '深灰', rgb: [92, 95, 102] },
  { name: '黑色', rgb: [28, 28, 32] },
  { name: '藏青', rgb: [33, 46, 74] },
  { name: '丹寧藍', rgb: [74, 107, 145] },
  { name: '霧藍', rgb: [144, 168, 190] },
  { name: '酒紅', rgb: [138, 34, 51] },
  { name: '柔粉', rgb: [224, 184, 188] },
  { name: '橄欖綠', rgb: [108, 118, 82] },
  { name: '墨綠', rgb: [42, 72, 58] },
  { name: '奶油黃', rgb: [238, 220, 165] },
];

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function closestColorName(r: number, g: number, b: number): string {
  let bestName = '米白';
  let bestDist = Infinity;
  for (const c of NAMED_COLORS) {
    const dr = r - c.rgb[0];
    const dg = g - c.rgb[1];
    const db = b - c.rgb[2];
    const dist = dr * dr + dg * dg + db * db;
    if (dist < bestDist) {
      bestDist = dist;
      bestName = c.name;
    }
  }
  return bestName;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('圖片載入失敗'));
    img.src = src;
  });
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.readAsDataURL(blob);
  });
}

export async function compressToWebP(
  blob: Blob,
  maxDimension: number,
  quality = 0.85
): Promise<{ dataUrl: string; canvas: HTMLCanvasElement }> {
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadImage(objectUrl);
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/webp', quality);
    return { dataUrl, canvas };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Studio Normalization (0 LLM):
 * 1. Auto-trim transparent margins to tight garment bounding box
 * 2. Gentle white-balance & exposure normalization for cohesive editorial lighting
 * 3. Center onto a uniform 4:5 studio canvas with 10% breathing margin & subtle contact shadow
 */
export async function normalizeStudioGarment(
  blob: Blob,
  targetWidth: number,
  quality = 0.86
): Promise<{ dataUrl: string; canvas: HTMLCanvasElement }> {
  const targetHeight = Math.round(targetWidth * 1.25); // 4:5 editorial ratio
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await loadImage(objectUrl);
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = img.width;
    srcCanvas.height = img.height;
    const srcCtx = srcCanvas.getContext('2d');
    if (!srcCtx) throw new Error('Canvas 2D context unavailable');
    srcCtx.drawImage(img, 0, 0);

    const imgData = srcCtx.getImageData(0, 0, img.width, img.height);
    const { data, width, height } = imgData;

    // 1. Find tight bounding box & collect tone stats
    let minX = width;
    let minY = height;
    let maxX = -1;
    let maxY = -1;
    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    let count = 0;
    let maxLum = 0;

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const a = data[idx + 3];
        if (a < 24) continue;

        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;

        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        rSum += r;
        gSum += g;
        bSum += b;
        count++;

        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > maxLum) maxLum = lum;
      }
    }

    if (maxX < minX || maxY < minY || count === 0) {
      return compressToWebP(blob, targetHeight, quality);
    }

    // 2. Gentle white-balance & exposure normalization (clamped to preserve true garment color)
    const avgR = rSum / count;
    const avgG = gSum / count;
    const avgB = bSum / count;
    const avgGray = (avgR + avgG + avgB) / 3;

    const clampGain = (g: number) => Math.max(0.9, Math.min(1.12, g));
    const gainR = 1 + (clampGain(avgGray / (avgR || 1)) - 1) * 0.45;
    const gainG = 1 + (clampGain(avgGray / (avgG || 1)) - 1) * 0.45;
    const gainB = 1 + (clampGain(avgGray / (avgB || 1)) - 1) * 0.45;

    // Lift underexposed photos slightly without blowing highlights
    const exposureBoost = maxLum > 0 && maxLum < 205 ? Math.min(1.15, 215 / maxLum) : 1;

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 10) continue;
      data[i] = Math.min(255, Math.round(data[i] * gainR * exposureBoost));
      data[i + 1] = Math.min(255, Math.round(data[i + 1] * gainG * exposureBoost));
      data[i + 2] = Math.min(255, Math.round(data[i + 2] * gainB * exposureBoost));
    }
    srcCtx.putImageData(imgData, 0, 0);

    // 3. Fit trimmed garment into 4:5 studio canvas with 10% uniform margin + subtle shadow
    const trimW = maxX - minX + 1;
    const trimH = maxY - minY + 1;
    const padX = targetWidth * 0.1;
    const padY = targetHeight * 0.1;
    const availW = targetWidth - padX * 2;
    const availH = targetHeight - padY * 2;
    const scale = Math.min(availW / trimW, availH / trimH);

    const drawW = Math.round(trimW * scale);
    const drawH = Math.round(trimH * scale);
    const drawX = Math.round((targetWidth - drawW) / 2);
    const drawY = Math.round((targetHeight - drawH) / 2);

    const outCanvas = document.createElement('canvas');
    outCanvas.width = targetWidth;
    outCanvas.height = targetHeight;
    const outCtx = outCanvas.getContext('2d');
    if (!outCtx) throw new Error('Canvas 2D context unavailable');

    outCtx.clearRect(0, 0, targetWidth, targetHeight);
    outCtx.shadowColor = 'rgba(23, 22, 26, 0.10)';
    outCtx.shadowBlur = Math.max(4, Math.round(targetWidth * 0.022));
    outCtx.shadowOffsetX = 0;
    outCtx.shadowOffsetY = Math.max(2, Math.round(targetWidth * 0.01));

    outCtx.drawImage(
      srcCanvas,
      minX,
      minY,
      trimW,
      trimH,
      drawX,
      drawY,
      drawW,
      drawH
    );

    const dataUrl = outCanvas.toDataURL('image/webp', quality);
    return { dataUrl, canvas: outCanvas };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function extractDominantColors(
  canvas: HTMLCanvasElement,
  maxColors = 2
): GarmentColor[] {
  const ctx = canvas.getContext('2d');
  if (!ctx) return [{ hex: '#e5e3de', name: '米白' }];

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;

  // Quantize RGB into 16-level buckets on opaque pixels
  const buckets = new Map<
    string,
    { count: number; rSum: number; gSum: number; bSum: number }
  >();

  const step = Math.max(1, Math.floor((width * height) / 4000));
  for (let i = 0; i < data.length; i += 4 * step) {
    const a = data[i + 3];
    if (a < 180) continue; // skip transparent background

    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  }

  if (buckets.size === 0) {
    return [{ hex: '#f5f4f2', name: '純白' }];
  }

  const sorted = Array.from(buckets.values()).sort((a, b) => b.count - a.count);
  const picked: GarmentColor[] = [];
  const seenNames = new Set<string>();

  for (const bucket of sorted) {
    const r = Math.round(bucket.rSum / bucket.count);
    const g = Math.round(bucket.gSum / bucket.count);
    const b = Math.round(bucket.bSum / bucket.count);
    const name = closestColorName(r, g, b);
    if (!seenNames.has(name)) {
      seenNames.add(name);
      picked.push({ hex: rgbToHex(r, g, b), name });
    }
    if (picked.length >= maxColors) break;
  }

  return picked;
}

export async function removeGarmentBackground(
  file: Blob,
  onProgress?: (progress: number) => void
): Promise<Blob> {
  const { removeBackground } = await import('@imgly/background-removal');
  return removeBackground(file, {
    output: { format: 'image/png', quality: 0.9 },
    progress: (_key, current, total) => {
      if (total > 0 && onProgress) {
        onProgress(Math.min(100, Math.round((current / total) * 100)));
      }
    },
  });
}
