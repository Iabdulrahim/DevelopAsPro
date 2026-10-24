"use client";

import { IMAGE_LIMITS } from "@/lib/abp/images";

/**
 * Prepares a design image in the browser before upload: small PNG/JPEG files are sent as they are;
 * anything larger is scaled to at most 1600 px and re-encoded as JPEG on a white background.
 * Re-encoding also strips hidden metadata (e.g. location). The server validates the result again.
 */
export class ImageReadError extends Error {}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

export async function prepareDesignImage(file: File): Promise<Blob> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new ImageReadError("read");
  }
  const { width, height } = bitmap;
  const longest = Math.max(width, height);
  const keepOriginal = (file.type === "image/png" || file.type === "image/jpeg") && file.size <= 1.5 * 1024 * 1024 && longest <= 2048;
  if (keepOriginal) {
    bitmap.close();
    return file;
  }

  let scale = Math.min(1, IMAGE_LIMITS.targetDimension / longest);
  for (let attempt = 0; attempt < 4; attempt++) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageReadError("read");
    ctx.fillStyle = "#ffffff"; // transparent PNG areas become white, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.9, 0.8, 0.7]) {
      const blob = await toBlob(canvas, quality);
      if (blob && blob.size <= IMAGE_LIMITS.maxBytes) {
        bitmap.close();
        return blob;
      }
    }
    scale *= 0.75;
  }
  bitmap.close();
  throw new ImageReadError("tooLarge");
}
