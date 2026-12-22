import { driveYearFromName, listDriveImages, listDriveSubfolders } from "@/lib/drive-api";
import { proxyImageUrl, sheetIdFromInput } from "@/lib/media-urls";

/** How often the folder list itself is re-read from Drive. */
const FOLDER_FRESH_MS = 15 * 1000;
/** How long one year folder's photos are reused before being re-read. */
const IMAGES_FRESH_MS = 10 * 60 * 1000;

let cache = { key: "", at: 0, years: [], total: 0 };
/** Per-folder photo lists, so a refresh only re-reads what actually changed. */
let folderPhotos = new Map();

async function folderIdFromSettings(b44) {
  const result = await b44.entities.SiteSettings.list();
  const rows = Array.isArray(result) ? result : (result.items ?? []);
  return sheetIdFromInput(rows[0]?.gallery_drive_folder);
}

const yearEntry = (folderId, year, files) => ({
  at: Date.now(),
  year,
  cover: proxyImageUrl(files[0].id, 1400),
  coverThumb: proxyImageUrl(files[0].id, 800),
  photos: files.map((file) => ({
    image: proxyImageUrl(file.id, 1600),
    thumb: proxyImageUrl(file.id, 640),
  })),
});

async function photosForFolder(accessToken, folder) {
  const known = folderPhotos.get(folder.id);
  if (known && Date.now() - known.at < IMAGES_FRESH_MS) return { ...known, year: folder.year };

  const files = await listDriveImages(accessToken, [folder.id], 20).catch(() => null);
  if (!files) return known ? { ...known, year: folder.year } : null;
  if (files.length === 0) {
    folderPhotos.delete(folder.id);
    return null;
  }

  const entry = yearEntry(folder.id, folder.year, files);
  folderPhotos.set(folder.id, entry);
  return entry;
}

/**
 * The gallery exactly as it is in the Drive folder right now: one entry per year
 * folder, with that folder's photographs. The folder list is re-read on every
 * visit (a new folder appears on its own within seconds) while each year's
 * photos are reused, so nothing has to be synced by hand and pages stay fast.
 */
export async function galleryFromDrive(b44) {
  try {
    const rawFolderId =
      process.env.GOOGLE_DRIVE_FOLDER_ID ||
      (await folderIdFromSettings(b44)) ||
      "1-42PaEK9ejPOqOlJyOStDDDjACHqlQ3Q";
    const folderId = rawFolderId.match(/folders\/([A-Za-z0-9_-]{10,})/)?.[1] || rawFolderId.trim();
    if (!folderId) return cache.key ? cache : null;
    if (cache.key === folderId && Date.now() - cache.at < FOLDER_FRESH_MS) return cache;
    if (cache.key !== folderId) folderPhotos = new Map();

    let accessToken = null;
    try {
      const conn = await b44.asServiceRole?.connectors?.getConnection?.("googledrive");
      accessToken = conn?.accessToken ?? null;
    } catch {
      accessToken = null;
    }
    if (!accessToken && !(process.env.GOOGLE_DRIVE_API_KEY || "AIzaSyDlj0Xa1Sjx0TvEVfsAe_x-O_qrA2BWS0g")) {
      return cache.key ? cache : null;
    }

    const folders = (await listDriveSubfolders(accessToken, folderId))
      .map((folder) => ({ id: folder.id, year: driveYearFromName(folder.name) }))
      .filter((folder) => folder.year)
      .sort((a, b) => b.year - a.year);

    const entries = await Promise.all(folders.map((folder) => photosForFolder(accessToken, folder)));

    const years = entries.filter(Boolean).map((entry) => ({
      id: `drive-${entry.year}`,
      year: entry.year,
      cover: entry.cover,
      coverThumb: entry.coverThumb,
      photos: entry.photos,
    }));

    cache = {
      key: folderId,
      at: Date.now(),
      years,
      total: years.reduce((sum, year) => sum + year.photos.length, 0),
    };

    return cache;
  } catch (err) {
    console.error("[galleryFromDrive]", err);
    // A hiccup reading Drive shows the last good copy rather than a broken page.
    return cache.key ? cache : null;
  }
}