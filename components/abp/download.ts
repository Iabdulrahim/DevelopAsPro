"use client";

/** File name from a Content-Disposition header (UTF-8 form preferred). */
export function filenameFrom(header: string | null, fallback: string): string {
  const utf8 = header?.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) return decodeURIComponent(utf8[1]);
  const plain = header?.match(/filename="?([^";]+)"?/i);
  return plain ? plain[1] : fallback;
}

/** Saves a Blob as a file in the browser. */
export function saveBlob(blob: Blob, name: string) {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
}

/**
 * Downloads an authenticated App Studio file (the session cookie is sent automatically).
 * Throws an Error with the server's friendly message when the request fails.
 */
export async function downloadFromApi(url: string, fallbackName: string, failed: string): Promise<string> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? failed);
  }
  const name = filenameFrom(res.headers.get("Content-Disposition"), fallbackName);
  saveBlob(await res.blob(), name);
  return name;
}
