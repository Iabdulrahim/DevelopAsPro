/**
 * Server-side validation of uploaded design images. The type is decided by the file's magic bytes —
 * never by the file name or the browser-declared type — so SVG, HTML or executables are rejected
 * even when renamed. Pure module (works on Uint8Array) so it is unit-tested.
 */

export const IMAGE_LIMITS = {
  /** Bytes per image (Vercel functions accept ≤ 4.5 MB request bodies). */
  maxBytes: 3 * 1024 * 1024,
  maxDimension: 6000,
  minDimension: 64,
  /** Longest side the browser scales a design to before upload. */
  targetDimension: 1600,
} as const;

export type ImageMime = "image/png" | "image/jpeg" | "image/webp";
export type SniffedImage = { mime: ImageMime; width: number; height: number };

const u16be = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];
const u16le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8);
const u24le = (b: Uint8Array, o: number) => b[o] | (b[o + 1] << 8) | (b[o + 2] << 16);
const u32be = (b: Uint8Array, o: number) => ((b[o] << 24) >>> 0) + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]);
const ascii = (b: Uint8Array, o: number, n: number) => String.fromCharCode(...b.subarray(o, o + n));

function png(b: Uint8Array): SniffedImage | null {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (b.length < 24 || !sig.every((v, i) => b[i] === v) || ascii(b, 12, 4) !== "IHDR") return null;
  return { mime: "image/png", width: u32be(b, 16), height: u32be(b, 20) };
}

function jpeg(b: Uint8Array): SniffedImage | null {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return null;
  let o = 2;
  while (o + 9 < b.length) {
    if (b[o] !== 0xff) return null;
    const marker = b[o + 1];
    if (marker === 0xff) {
      o++;
      continue;
    }
    const len = u16be(b, o + 2);
    // SOF0–SOF15 except DHT (C4), JPG (C8) and DAC (CC) carry the frame size.
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker))
      return { mime: "image/jpeg", height: u16be(b, o + 5), width: u16be(b, o + 7) };
    if (len < 2) return null;
    o += 2 + len;
  }
  return null;
}

function webp(b: Uint8Array): SniffedImage | null {
  if (b.length < 30 || ascii(b, 0, 4) !== "RIFF" || ascii(b, 8, 4) !== "WEBP") return null;
  const chunk = ascii(b, 12, 4);
  if (chunk === "VP8 ") return { mime: "image/webp", width: u16le(b, 26) & 0x3fff, height: u16le(b, 28) & 0x3fff };
  if (chunk === "VP8L") {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return { mime: "image/webp", width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8X") return { mime: "image/webp", width: u24le(b, 24) + 1, height: u24le(b, 27) + 1 };
  return null;
}

/** PNG, JPEG or WebP with its pixel size — or null for anything else (SVG, GIF, HTML, …). */
export function sniffImage(bytes: Uint8Array): SniffedImage | null {
  return png(bytes) ?? jpeg(bytes) ?? webp(bytes);
}

export type ImageCheck = { ok: true; image: SniffedImage } | { ok: false; error: "empty" | "tooLarge" | "type" | "dimensions" };

export function validateImageUpload(bytes: Uint8Array): ImageCheck {
  if (!bytes.length) return { ok: false, error: "empty" };
  if (bytes.length > IMAGE_LIMITS.maxBytes) return { ok: false, error: "tooLarge" };
  const image = sniffImage(bytes);
  if (!image) return { ok: false, error: "type" };
  const { width, height } = image;
  if (width < IMAGE_LIMITS.minDimension || height < IMAGE_LIMITS.minDimension || width > IMAGE_LIMITS.maxDimension || height > IMAGE_LIMITS.maxDimension)
    return { ok: false, error: "dimensions" };
  return { ok: true, image };
}

/** Who may read a private design image: its owner, or an admin (read-only review). */
export function canReadDesign(viewer: { id: number; role: string }, ownerId: number): boolean {
  return viewer.id === ownerId || viewer.role === "admin";
}
