/** Pure URL helpers shared by the server functions and the image route. */

/**
 * Drive photos are served through the app's own image route, so no public share
 * is needed. `width` asks Drive for a resized copy rather than the full file.
 */
export const proxyImageUrl = (fileId, width = 1200) =>
  `/api/public-routes/gallery-image?id=${fileId}&w=${width}`;

/** Accepts a full Sheets/Drive link (file, folder or ?id=) or a bare id. */
export function sheetIdFromInput(input) {
  if (!input) return null;
  const value = String(input).trim();
  const fromUrl =
    value.match(/\/d\/([a-zA-Z0-9_-]{20,})/) ??
    value.match(/\/folders\/([a-zA-Z0-9_-]{20,})/) ??
    value.match(/[?&]id=([a-zA-Z0-9_-]{20,})/);
  if (fromUrl) return fromUrl[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(value)) return value;
  return null;
}

/** Rewrites a stored Drive image URL (any form) to the app's image route. */
export function normaliseImageUrl(url) {
  const raw = String(url ?? "").trim();
  if (!raw || raw.startsWith("/api/public-routes/gallery-image")) return raw;
  const drive =
    raw.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]{20,})/) ??
    raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  if (drive && /google/i.test(raw)) return proxyImageUrl(drive[1]);
  return raw;
}