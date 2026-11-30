/**
 * Reads a Google Sheet through the Drive API (export as CSV) and turns its rows
 * into gallery photo records. Used by the admin sync and by the gallery when the
 * Sheet is the master list.
 */

const CSV_MIME = "text/csv";

/** Accepts a full Sheets link, a Drive link or a bare file id. */
export function sheetIdFromInput(input) {
  if (!input) return null;
  const value = String(input).trim();
  const fromUrl = value.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
  if (fromUrl) return fromUrl[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(value)) return value;
  return null;
}

/** Sheet tab id (?gid=) when the link points at one tab. */
export function sheetGidFromInput(input) {
  const match = String(input ?? "").match(/[?&#]gid=(\d+)/);
  return match ? match[1] : null;
}

export async function fetchSheetCsv(accessToken, sheetId, gid) {
  const params = new URLSearchParams({ mimeType: CSV_MIME });
  if (gid) params.set("gid", gid);

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${sheetId}/export?${params.toString()}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok) throw new Error(`Google Sheet ${response.status}`);

  return await response.text();
}

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(field);
      field = "";
    } else if (char === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (char !== "\r") {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ""));
}

const normaliseHeader = (value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

const HEADER_ALIASES = {
  year: ["year", "yr", "varsh"],
  image: ["image", "imageurl", "photo", "photourl", "drive", "drivelink", "link", "url", "fileid"],
  caption_en: ["captionen", "captionenglish", "caption"],
  caption_gu: ["captiongu", "captiongujarati"],
  alt_text: ["alttext", "alt"],
  display_order: ["displayorder", "order", "sort"],
  published: ["published", "visible", "show"],
};

function mapHeaders(headerRow) {
  const map = {};
  headerRow.forEach((cell, index) => {
    const key = normaliseHeader(cell);
    Object.entries(HEADER_ALIASES).forEach(([field, aliases]) => {
      if (map[field] === undefined && aliases.includes(key)) map[field] = index;
    });
  });
  return map;
}

/** Turns a Drive share link or file id into a public image URL. */
export function imageUrlFromCell(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw)) {
    const id = raw.match(/\/d\/([a-zA-Z0-9_-]{20,})/);
    if (id) return `https://lh3.googleusercontent.com/d/${id[1]}=w1600`;
    return raw;
  }
  if (/^[a-zA-Z0-9_-]{20,}$/.test(raw)) {
    return `https://lh3.googleusercontent.com/d/${raw}=w1600`;
  }
  return raw;
}

const isTruthy = (value) => {
  const text = String(value ?? "").trim().toLowerCase();
  if (text === "") return true;
  return !["false", "no", "0", "n", "hide", "hidden", "draft"].includes(text);
};

/** Sheet rows to photo objects: { year, image, caption_en, caption_gu, alt_text, display_order, published }. */
export function photosFromCsv(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) return [];

  const headers = mapHeaders(rows[0]);
  if (headers.image === undefined) return [];

  const cell = (row, field) => (headers[field] === undefined ? "" : String(row[headers[field]] ?? "").trim());

  return rows.slice(1).map((row, index) => {
    const order = Number(cell(row, "display_order"));
    return {
      year: Number(cell(row, "year")) || null,
      image: imageUrlFromCell(cell(row, "image")),
      caption_en: cell(row, "caption_en"),
      caption_gu: cell(row, "caption_gu"),
      alt_text: cell(row, "alt_text"),
      display_order: Number.isFinite(order) && cell(row, "display_order") !== "" ? order : index,
      published: isTruthy(cell(row, "published")),
    };
  }).filter((photo) => photo.image);
}