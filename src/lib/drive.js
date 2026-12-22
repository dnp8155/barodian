const ID_PATTERNS = [
  /\/file\/d\/([A-Za-z0-9_-]{10,})/,
  /\/d\/([A-Za-z0-9_-]{10,})/,
  /[?&]id=([A-Za-z0-9_-]{10,})/,
  /googleusercontent\.com\/d\/([A-Za-z0-9_-]{10,})/,
];

const FOLDER_PATTERN = /drive\.google\.com\/(?:drive\/)?(?:u\/\d+\/)?folders\//;
const IMAGE_PATTERN = /^https?:\/\/\S+\.(?:jpg|jpeg|png|webp|gif|avif)(?:\?\S*)?$/i;

/** Extracts a Google Drive file id from any share link, or null. */
export function driveFileId(value) {
  if (!value) return null;
  const url = String(value).trim();
  if (!/google\.com|googleusercontent\.com/.test(url)) return null;
  for (const pattern of ID_PATTERNS) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/** Turns a Drive share link into a direct image URL the browser can render. */
export function toDisplayImageUrl(value, width = 1600) {
  if (!value) return "";
  const url = String(value).trim();
  const id = driveFileId(url);
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${width}` : url;
}

/** Extracts a Google Drive folder id from a folder share link, or null. */
export function driveFolderId(value) {
  if (!value) return null;
  const match = String(value)
    .trim()
    .match(/folders\/([A-Za-z0-9_-]{10,})/);
  return match ? match[1] : null;
}

/**
 * Reads pasted text (one link per line) into renderable image URLs.
 * Folder links are reported separately because they need the Drive API.
 */
export function parseImageLinks(text) {
  const tokens = String(text ?? "")
    .split(/[\s,]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  const urls = [];
  let folders = 0;

  for (const token of tokens) {
    if (FOLDER_PATTERN.test(token)) {
      folders += 1;
      continue;
    }
    const id = driveFileId(token);
    if (id) {
      urls.push(`https://lh3.googleusercontent.com/d/${id}=w1600`);
      continue;
    }
    if (IMAGE_PATTERN.test(token)) urls.push(token);
  }

  return { urls: [...new Set(urls)], folders };
}