import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { VALIDATION_LIMITS } from '../types/app';

const mediaCache = new Map<string, string>();

export function sanitizeExternalUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('media:')) {
    return trimmed;
  }
  try {
    const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<{ dataUrl: string; mimeType: 'image/jpeg' | 'image/webp' }> {
  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to load image for compression'));
      el.src = bitmapUrl;
    });

    let { width, height } = img;
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.max(1, Math.round(width * ratio));
      height = Math.max(1, Math.round(height * ratio));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    ctx.drawImage(img, 0, 0, width, height);

    let q = quality;
    let dataUrl = canvas.toDataURL('image/jpeg', q);
    while (dataUrl.length > VALIDATION_LIMITS.MEDIA_DATA_URL_MAX && q > 0.35) {
      q -= 0.12;
      dataUrl = canvas.toDataURL('image/jpeg', q);
    }

    if (dataUrl.length > VALIDATION_LIMITS.MEDIA_DATA_URL_MAX) {
      // Scale down further if still over limit
      const scale = 0.7;
      canvas.width = Math.max(100, Math.round(width * scale));
      canvas.height = Math.max(100, Math.round(height * scale));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    }

    return { dataUrl, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export async function uploadCompressedDataUrl(
  ownerId: string,
  dataUrl: string,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg'
): Promise<string> {
  if (dataUrl.length > VALIDATION_LIMITS.MEDIA_DATA_URL_MAX) {
    throw new Error('Image exceeds maximum compressed size (450KB).');
  }
  const mediaId = `med_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `media/${mediaId}`;
  try {
    await setDoc(doc(db, 'media', mediaId), {
      ownerId,
      mimeType,
      dataUrl,
      createdAt: serverTimestamp(),
    });
    mediaCache.set(mediaId, dataUrl);
    return `media:${mediaId}`;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function uploadImageFile(file: File, ownerId: string, maxDimension = 1200): Promise<string> {
  const { dataUrl, mimeType } = await compressImageFile(file, maxDimension);
  return uploadCompressedDataUrl(ownerId, dataUrl, mimeType);
}

export async function resolveMediaUrl(ref: string | undefined): Promise<string> {
  if (!ref) return '';
  if (!ref.startsWith('media:')) {
    return ref;
  }
  const mediaId = ref.slice('media:'.length);
  if (mediaCache.has(mediaId)) {
    return mediaCache.get(mediaId)!;
  }
  if (!VALIDATION_LIMITS.ID_REGEX.test(mediaId)) {
    return '';
  }
  try {
    const snap = await getDoc(doc(db, 'media', mediaId));
    if (snap.exists()) {
      const dataUrl = snap.data().dataUrl as string;
      mediaCache.set(mediaId, dataUrl);
      return dataUrl;
    }
  } catch (err) {
    console.warn('Could not resolve media asset:', mediaId, err);
  }
  return '';
}

export function getCachedMedia(ref: string | undefined): string | null {
  if (!ref) return null;
  if (!ref.startsWith('media:')) return ref;
  return mediaCache.get(ref.slice('media:'.length)) ?? null;
}
