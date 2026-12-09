import type { AvatarMood } from '../types/lifeos';
import {
  COMPANION_SHEET_URL,
  getAssetSheetCropForMood,
} from './productivityRules';

const cutoutCache = new Map<AvatarMood, string>();
const inFlightCache = new Map<AvatarMood, Promise<string | null>>();

let sharedSheetPromise: Promise<HTMLImageElement | null> | null = null;

function loadSheetImage(): Promise<HTMLImageElement | null> {
  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  if (sharedSheetPromise) return sharedSheetPromise;

  sharedSheetPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = COMPANION_SHEET_URL;
  });

  return sharedSheetPromise;
}

/**
 * Extracts a transparent PNG cutout for a mood tile from the 4x2 Asset Sheet
 * using an edge-seeded BFS flood fill so the solid pastel backdrop becomes
 * alpha=0 while closed cel-shaded outlines & interior highlights stay intact.
 */
export async function getTransparentSheetCutout(mood: AvatarMood): Promise<string | null> {
  const cached = cutoutCache.get(mood);
  if (cached) return cached;

  const existingPromise = inFlightCache.get(mood);
  if (existingPromise) return existingPromise;

  const crop = getAssetSheetCropForMood(mood);
  if (!crop) return null;

  const work = (async () => {
    const img = await loadSheetImage();
    if (!img || typeof document === 'undefined') return null;

    const w = crop.cropWidth;
    const h = crop.cropHeight;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, crop.x, crop.y, w, h, 0, 0, w, h);

    let imgData: ImageData;
    try {
      imgData = ctx.getImageData(0, 0, w, h);
    } catch {
      return null;
    }

    const data = imgData.data;

    // Sample outer perimeter median-ish background color (top-left/top-right corners inside card)
    const sampleCoords: Array<[number, number]> = [
      [8, 6],
      [w - 9, 6],
      [8, 40],
      [w - 9, 40],
      [Math.floor(w / 2), 4],
    ];
    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    for (const [sx, sy] of sampleCoords) {
      const idx = (sy * w + sx) * 4;
      sumR += data[idx];
      sumG += data[idx + 1];
      sumB += data[idx + 2];
    }
    const bgR = Math.round(sumR / sampleCoords.length);
    const bgG = Math.round(sumG / sampleCoords.length);
    const bgB = Math.round(sumB / sampleCoords.length);

    const total = w * h;
    const visited = new Uint8Array(total);
    const bgMask = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const isBackdropColor = (pixelIndex: number, tol: number): boolean => {
      const i = pixelIndex * 4;
      const dr = Math.abs(data[i] - bgR);
      const dg = Math.abs(data[i + 1] - bgG);
      const db = Math.abs(data[i + 2] - bgB);
      // Avoid erasing dark ink outline (#1E1D26)
      const brightness = data[i] + data[i + 1] + data[i + 2];
      if (brightness < 240) return false;
      return dr <= tol && dg <= tol && db <= tol;
    };

    const enqueue = (p: number) => {
      if (visited[p]) return;
      visited[p] = 1;
      if (isBackdropColor(p, 34)) {
        bgMask[p] = 1;
        queue[tail++] = p;
      }
    };

    // Seed top, left, and right edges (and corners)
    for (let x = 0; x < w; x++) {
      enqueue(x);
      enqueue((h - 1) * w + x);
    }
    for (let y = 0; y < h; y++) {
      enqueue(y * w);
      enqueue(y * w + (w - 1));
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % w;
      const y = (p - x) / w;

      if (x > 0) enqueue(p - 1);
      if (x < w - 1) enqueue(p + 1);
      if (y > 0) enqueue(p - w);
      if (y < h - 1) enqueue(p + w);
    }

    // Apply transparency + 1px anti-alias feather on boundary pixels
    for (let p = 0; p < total; p++) {
      if (bgMask[p]) {
        data[p * 4 + 3] = 0;
      } else {
        const x = p % w;
        const y = (p - x) / w;
        let bgNeighbors = 0;
        if (x > 0 && bgMask[p - 1]) bgNeighbors++;
        if (x < w - 1 && bgMask[p + 1]) bgNeighbors++;
        if (y > 0 && bgMask[p - w]) bgNeighbors++;
        if (y < h - 1 && bgMask[p + w]) bgNeighbors++;
        if (bgNeighbors > 0 && isBackdropColor(p, 56)) {
          data[p * 4 + 3] = Math.max(0, Math.round(data[p * 4 + 3] * (1 - bgNeighbors * 0.22)));
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    const dataUrl = canvas.toDataURL('image/png');
    cutoutCache.set(mood, dataUrl);
    return dataUrl;
  })();

  inFlightCache.set(mood, work);
  const res = await work;
  inFlightCache.delete(mood);
  return res;
}
