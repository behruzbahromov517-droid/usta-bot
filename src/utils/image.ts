import type { MessageAttachment } from '../shared/types';

const MAX_DIMENSION = 1600;
const ACCEPTED_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

export function isAcceptedImageFile(file: File): boolean {
  return ACCEPTED_TYPES.has(file.type);
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Rasmni o'qib bo'lmadi"));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Rasmni qayta ishlab bo'lmadi"));
    img.src = src;
  });
}

export async function processImageAttachment(file: File): Promise<MessageAttachment> {
  if (!isAcceptedImageFile(file)) {
    throw new Error("Faqat PNG, JPEG, WebP yoki GIF rasmlarni yuklash mumkin.");
  }

  const originalDataUrl = await fileToDataUrl(file);
  let mimeType = file.type;
  let finalDataUrl = originalDataUrl;

  if (file.type !== 'image/gif' && file.size > 450 * 1024) {
    try {
      const img = await loadImage(originalDataUrl);
      const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const compressed = canvas.toDataURL('image/jpeg', 0.84);
        if (compressed.length < originalDataUrl.length) {
          finalDataUrl = compressed;
          mimeType = 'image/jpeg';
        }
      }
    } catch {
      // Fallback to original file if canvas compression fails.
    }
  }

  const base64 = finalDataUrl.split(',')[1] ?? '';
  if (!base64) {
    throw new Error("Rasm ma'lumoti bo'sh.");
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || 'rasm.jpg',
    mimeType,
    data: base64,
    previewUrl: finalDataUrl,
  };
}
