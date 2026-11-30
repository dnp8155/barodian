import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  driveImageUrl,
  driveYearFromName,
  isPubliclyReadable,
  listDriveImages,
  listDriveSubfolders,
} from "@/lib/drive.server";
import {
  fetchSheetCsv,
  photosFromCsv,
  sheetGidFromInput,
  sheetIdFromInput,
} from "@/lib/sheet.server";

export const getServerInfo = createServerFn({ method: "GET" }).handler(async () => ({
  renderedAt: new Date().toISOString(),
}));

const DIRECTORY_ENTITIES = {
  murtikar: "Murtikar",
  "dhol-tasha": "DholTasha",
  dj: "DjService",
};

const asItems = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

const PHOTO_PAGE_SIZE = 60;

async function firstRecord(b44, entity) {
  const items = asItems(await b44.entities[entity].list());
  return items[0] ?? null;
}

const byFeaturedThenName = (a, b) => {
  const f = Number(b.is_featured ?? false) - Number(a.is_featured ?? false);
  if (f !== 0) return f;
  return String(a.name_en ?? "").localeCompare(String(b.name_en ?? ""));
};

/** Site-wide settings and homepage copy, read once by the public layout. */
export const getSiteContext = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b44 = context.getBase44();
  const [settings, homepage] = await Promise.all([
    firstRecord(b44, "SiteSettings"),
    firstRecord(b44, "HomepageContent"),
  ]);
  return { settings, homepage };
});

async function publishedPhotosCount(b44) {
  const result = await b44.entities.GalleryPhoto.aggregate({
    query: { published: true },
    groupBy: "gallery_year_id",
  });
  const rows = Array.isArray(result) ? result : (result?.rows ?? []);
  const counts = {};
  for (const row of rows) {
    if (row.gallery_year_id) counts[row.gallery_year_id] = row.count ?? 0;
  }
  return counts;
}

const SHEET_CACHE_MS = 120000;
let sheetCache = { id: "", at: 0, photos: [] };

/**
 * The photographs in the Google Sheet set in website settings, or null when no
 * Sheet is configured. Cached briefly so a busy archive does not hammer Google.
 */
async function gallerySheetPhotos(b44) {
  const settings = await firstRecord(b44, "SiteSettings");
  const link = settings?.gallery_sheet_url;
  const sheetId = sheetIdFromInput(link);
  if (!sheetId) return null;
  if (sheetCache.id === sheetId && Date.now() - sheetCache.at < SHEET_CACHE_MS) {
    return sheetCache.photos;
  }

  try {
    const { accessToken } = await b44.asServiceRole.connectors.getConnection("googledrive");
    const csv = await fetchSheetCsv(accessToken, sheetId, sheetGidFromInput(link));
    const photos = photosFromCsv(csv).filter((photo) => photo.published);
    sheetCache = { id: sheetId, at: Date.now(), photos };
    return photos;
  } catch {
    // An unreadable Sheet falls back to the stored records rather than a blank site.
    return null;
  }
}

const countsByYearNumber = (photos) => {
  const counts = {};
  for (const photo of photos) {
    if (!photo.year) continue;
    counts[photo.year] = (counts[photo.year] ?? 0) + 1;
  }
  return counts;
};

/** One year's photographs from the Sheet, in display order, with stable ids. */
const sheetYearPhotos = (photos, number) =>
  photos
    .filter((photo) => Number(photo.year) === Number(number))
    .sort((a, b) => a.display_order - b.display_order)
    .map((photo, index) => ({ ...photo, id: `sheet-${number}-${index}` }));

/** A year from the Sheet: the stored record when one exists, else a derived one. */
async function sheetYearFromId(b44, yearId) {
  const synthetic = /^sheet-(\d{4})$/.exec(yearId);

  if (synthetic) {
    const number = Number(synthetic[1]);
    const record =
      asItems(await b44.entities.GalleryYear.filter({ year: number }, { limit: 1 }))[0] ?? null;
    if (record?.published === false) return null;
    return (
      record ?? {
        id: yearId,
        year: number,
        title_en: `${number} Ganpati Utsav`,
        title_gu: `${number} ગણપતિ ઉત્સવ`,
        description_en: "",
        description_gu: "",
        cover_image: "",
        published: true,
      }
    );
  }

  try {
    const record = await b44.entities.GalleryYear.get(yearId);
    if (!record || record.published === false) return null;
    return record;
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

/** Uses a year's first photograph as its cover when none was chosen. */
async function withCovers(b44, years, sheetPhotos = null) {
  if (sheetPhotos) {
    const firstByYear = {};
    for (const photo of sheetPhotos) {
      if (photo.year && !firstByYear[photo.year]) firstByYear[photo.year] = photo.image;
    }
    return years.map((year) =>
      year.cover_image ? year : { ...year, cover_image: firstByYear[year.year] ?? "" }
    );
  }

  const missing = years.filter((year) => !year.cover_image).map((year) => year.id);
  if (missing.length === 0) return years;

  const photos = asItems(
    await b44.entities.GalleryPhoto.filter(
      { published: true, gallery_year_id: { $in: missing } },
      { sort: "display_order", limit: 400 }
    )
  );

  const firstByYear = {};
  for (const photo of photos) {
    if (photo.gallery_year_id && !firstByYear[photo.gallery_year_id]) {
      firstByYear[photo.gallery_year_id] = photo.image;
    }
  }

  return years.map((year) =>
    year.cover_image ? year : { ...year, cover_image: firstByYear[year.id] ?? "" }
  );
}

/** Published years, newest first, with a photo count for each. */
export const getGalleryYears = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b44 = context.getBase44();
  const [yearPage, sheetPhotos] = await Promise.all([
    b44.entities.GalleryYear.list({ sort: "-year", limit: 300 }),
    gallerySheetPhotos(b44),
  ]);
  const records = asItems(yearPage);

  if (sheetPhotos) {
    const counts = countsByYearNumber(sheetPhotos);
    const recordByYear = new Map(records.map((record) => [Number(record.year), record]));

    const years = Object.keys(counts)
      .map(Number)
      .sort((a, b) => b - a)
      .map((number) => {
        const record = recordByYear.get(number) ?? null;
        if (record && record.published === false) return null;
        return {
          id: record?.id ?? `sheet-${number}`,
          year: number,
          title_en: record?.title_en || `${number} Ganpati Utsav`,
          title_gu: record?.title_gu || `${number} ગણપતિ ઉત્સવ`,
          description_en: record?.description_en || "",
          description_gu: record?.description_gu || "",
          cover_image: record?.cover_image || "",
          published: true,
          photo_count: counts[number] ?? 0,
        };
      })
      .filter(Boolean);

    return { years: await withCovers(b44, years, sheetPhotos), totalPhotos: sheetPhotos.length };
  }

  const counts = await publishedPhotosCount(b44);
  const years = records
    .filter((year) => year.published !== false && (counts[year.id] ?? 0) > 0)
    .map((year) => ({ ...year, photo_count: counts[year.id] ?? 0 }));

  return {
    years: await withCovers(b44, years),
    totalPhotos: Object.values(counts).reduce((sum, n) => sum + n, 0),
  };
});

/** One year plus its published photographs. */
export const getGalleryYear = createServerFn({ method: "GET" })
  .validator((input) => z.object({ yearId: z.string().min(1).max(64) }).parse(input))
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const sheetPhotos = await gallerySheetPhotos(b44);

    if (sheetPhotos) {
      const year = await sheetYearFromId(b44, data.yearId);
      if (!year) return null;

      const all = sheetYearPhotos(sheetPhotos, year.year);
      if (all.length === 0) return null;

      return {
        year: { ...year, cover_image: year.cover_image || all[0].image },
        photos: all.slice(0, PHOTO_PAGE_SIZE),
        nextCursor: all.length > PHOTO_PAGE_SIZE ? String(PHOTO_PAGE_SIZE) : null,
        total: all.length,
      };
    }

    let year = null;
    try {
      year = await b44.entities.GalleryYear.get(data.yearId);
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
    if (!year || year.published === false) return null;

    const page = await b44.entities.GalleryPhoto.filter(
      { gallery_year_id: year.id, published: true },
      { sort: "display_order", limit: PHOTO_PAGE_SIZE }
    );

    return {
      year,
      photos: asItems(page),
      nextCursor: page?.next_cursor ?? null,
      total: await b44.entities.GalleryPhoto.count({ gallery_year_id: year.id, published: true }),
    };
  });

/** The next batch of a year's photographs, so every photo in the archive is reachable. */
export const getGalleryPhotos = createServerFn({ method: "GET" })
  .validator((input) =>
    z.object({ yearId: z.string().min(1).max(64), cursor: z.string().min(1).max(1024) }).parse(input)
  )
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const sheetPhotos = await gallerySheetPhotos(b44);

    if (sheetPhotos) {
      const year = await sheetYearFromId(b44, data.yearId);
      if (!year) return { photos: [], nextCursor: null };

      const all = sheetYearPhotos(sheetPhotos, year.year);
      const offset = Number(data.cursor) || 0;
      const next = offset + PHOTO_PAGE_SIZE;
      return {
        photos: all.slice(offset, next),
        nextCursor: next < all.length ? String(next) : null,
      };
    }

    const page = await b44.entities.GalleryPhoto.filter(
      { gallery_year_id: data.yearId, published: true },
      { sort: "display_order", limit: PHOTO_PAGE_SIZE, cursor: data.cursor }
    );
    return { photos: asItems(page), nextCursor: page?.next_cursor ?? null };
  });

/** Everything the homepage needs: the featured years and directory profiles. */
export const getHomepageFeeds = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b44 = context.getBase44();
  const [homepage, yearPage, sheetPhotos, murtikars, dhol, dj] = await Promise.all([
    firstRecord(b44, "HomepageContent"),
    b44.entities.GalleryYear.list({ sort: "-year", limit: 300 }),
    gallerySheetPhotos(b44),
    b44.entities.Murtikar.filter({ is_published: true }, { limit: 12 }),
    b44.entities.DholTasha.filter({ is_published: true }, { limit: 12 }),
    b44.entities.DjService.filter({ is_published: true }, { limit: 12 }),
  ]);

  const counts = sheetPhotos ? countsByYearNumber(sheetPhotos) : await publishedPhotosCount(b44);
  const countFor = (year) => (sheetPhotos ? (counts[year.year] ?? 0) : (counts[year.id] ?? 0));

  const allYears = asItems(yearPage).filter(
    (year) => year.published !== false && countFor(year) > 0
  );
  const featuredIds = homepage?.featured_year_ids ?? [];
  const chosen = featuredIds.length
    ? allYears.filter((year) => featuredIds.includes(year.id))
    : allYears.slice(0, 8);

  const years = await withCovers(
    b44,
    chosen.map((year) => ({ ...year, photo_count: countFor(year) })),
    sheetPhotos
  );

  const pick = (ids, items) => {
    const sorted = [...asItems(items)].sort(byFeaturedThenName);
    if (!ids?.length) return sorted.slice(0, 3);
    const set = ids;
    return sorted.filter((item) => set.includes(item.id)).slice(0, 3);
  };

  return {
    years,
    murtikars: pick(homepage?.featured_murtikar_ids, murtikars),
    dhol: pick(homepage?.featured_dhol_ids, dhol),
    dj: pick(homepage?.featured_dj_ids, dj),
  };
});

/** Published directory entries for one of the three public directories. */
export const getDirectory = createServerFn({ method: "GET" })
  .validator((input) => z.object({ kind: z.enum(["murtikar", "dhol-tasha", "dj"]) }).parse(input))
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const entity = DIRECTORY_ENTITIES[data.kind];
    const items = asItems(await b44.entities[entity].filter({ is_published: true }, { limit: 300 }));
    return { items: [...items].sort(byFeaturedThenName) };
  });

/** A single published profile; null when it does not exist or is unpublished. */
export const getProfile = createServerFn({ method: "GET" })
  .validator((input) =>
    z.object({ kind: z.enum(["murtikar", "dhol-tasha", "dj"]), id: z.string().min(1).max(64) }).parse(input)
  )
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const entity = DIRECTORY_ENTITIES[data.kind];
    try {
      const item = await b44.entities[entity].get(data.id);
      if (!item || item.is_published === false) return null;
      return item;
    } catch (error) {
      if (error?.status === 404) return null;
      throw error;
    }
  });

/** About page copy, with defaults applied by the page itself. */
export const getAboutContent = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  return await firstRecord(context.getBase44(), "AboutContent");
});

const enquirySchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().default(""),
  subject: z.string().trim().max(160).optional().default(""),
  message: z.string().trim().min(1).max(4000),
});

/** Public contact form. Anyone may submit; only admins can read what comes in. */
export const submitEnquiry = createServerFn({ method: "POST" })
  .validator((input) => enquirySchema.parse(input))
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    await b44.entities.Enquiry.create({
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
      status: "new",
    });
    return { ok: true };
  });

/**
 * Lists the images inside one Google Drive folder (admin only) so the gallery
 * can import them in bulk. Reads the site owner's own Drive connection.
 */
export const listDriveFolderImages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator((input) => z.object({ folderId: z.string().min(10).max(120) }).parse(input))
  .handler(async ({ context, data }) => {
    if (context.user?.role !== "admin") throw new Error("Admins only");

    const { accessToken } = await context
      .getBase44()
      .asServiceRole.connectors.getConnection("googledrive");

    const params = new URLSearchParams({
      q: `'${data.folderId}' in parents and mimeType contains 'image/' and trashed = false`,
      fields: "files(id,name,mimeType)",
      pageSize: "300",
      orderBy: "name",
      includeItemsFromAllDrives: "true",
      supportsAllDrives: "true",
    });

    const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new Error(`Google Drive ${response.status}`);

    const payload = await response.json();
    let rawFiles = payload.files ?? [];

    // Year folders often hold event subfolders: read one level deeper when the
    // folder itself has no photos.
    if (rawFiles.length === 0) {
      const subParams = new URLSearchParams({
        q: `'${data.folderId}' in parents and mimeType = 'application/vnd.google-apps.folder' and trashed = false`,
        fields: "files(id)",
        pageSize: "25",
      });
      const subResponse = await fetch(`https://www.googleapis.com/drive/v3/files?${subParams}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const subFolders = subResponse.ok ? ((await subResponse.json()).files ?? []) : [];
      if (subFolders.length > 0) {
        const parents = subFolders.map((folder) => `'${folder.id}' in parents`).join(" or ");
        const nestedParams = new URLSearchParams({
          q: `(${parents}) and mimeType contains 'image/' and trashed = false`,
          fields: "files(id,name,mimeType)",
          pageSize: "300",
          orderBy: "name",
        });
        const nested = await fetch(`https://www.googleapis.com/drive/v3/files?${nestedParams}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (nested.ok) rawFiles = (await nested.json()).files ?? [];
      }
    }

    const files = rawFiles.map((file) => ({
      id: file.id,
      name: file.name,
      image: `https://lh3.googleusercontent.com/d/${file.id}=w1600`,
    }));

    // The public gallery renders these URLs without a token, so the photos must
    // be readable by anyone with the link. Probe the first one to warn the admin.
    let shared = true;
    if (files[0]) {
      const probe = await fetch(files[0].image, { headers: { Range: "bytes=0-0" } });
      shared = probe.ok || probe.status === 206;
    }

    return { files, shared };
  });

/** Year folders inside a parent Drive folder, with a photo count for each (admin only). */
export const listDriveYearFolders = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator((input) => z.object({ parentFolderId: z.string().min(10).max(120) }).parse(input))
  .handler(async ({ context, data }) => {
    if (context.user?.role !== "admin") throw new Error("Admins only");

    const { accessToken } = await context
      .getBase44()
      .asServiceRole.connectors.getConnection("googledrive");

    const folders = (await listDriveSubfolders(accessToken, data.parentFolderId))
      .map((folder) => ({ id: folder.id, name: folder.name, year: driveYearFromName(folder.name) }))
      .filter((folder) => folder.year)
      .sort((a, b) => b.year - a.year);

    if (folders.length === 0) return { years: [], shared: true };

    const images = await listDriveImages(
      accessToken,
      folders.map((folder) => folder.id),
      20
    );

    const years = folders.map((folder) => ({
      folderId: folder.id,
      name: folder.name,
      year: folder.year,
      count: images.filter((image) => (image.parents ?? []).includes(folder.id)).length,
    }));

    const shared = images[0] ? await isPubliclyReadable(driveImageUrl(images[0].id)) : true;
    return { years, shared };
  });

/** Imports one year folder into that year's gallery, skipping photos already there. */
export const importDriveYear = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator((input) =>
    z
      .object({
        folderId: z.string().min(10).max(120),
        year: z.number().int().min(1900).max(2200),
      })
      .parse(input)
  )
  .handler(async ({ context, data }) => {
    if (context.user?.role !== "admin") throw new Error("Admins only");

    const b44 = context.getBase44();
    const { accessToken } = await b44.asServiceRole.connectors.getConnection("googledrive");

    const files = await listDriveImages(accessToken, [data.folderId]);
    if (files.length === 0) return { added: 0, total: 0 };

    const existingYears = asItems(
      await b44.entities.GalleryYear.filter({ year: data.year }, { limit: 5 })
    );
    let yearRecord = existingYears[0];

    if (!yearRecord) {
      yearRecord = await b44.entities.GalleryYear.create({
        year: data.year,
        title_en: `${data.year} Ganpati Utsav`,
        title_gu: `${data.year} ગણપતિ ઉત્સવ`,
        description_en: "",
        description_gu: "",
        cover_image: driveImageUrl(files[0].id),
        published: true,
        display_order: 0,
      });
    }

    const existingPhotos = asItems(
      await b44.entities.GalleryPhoto.filter({ gallery_year_id: yearRecord.id }, { limit: 500 })
    );
    const seen = new Set(existingPhotos.map((photo) => photo.image));
    let order =
      existingPhotos.reduce((max, photo) => Math.max(max, Number(photo.display_order) || 0), -1) + 1;

    const fresh = files
      .map((file) => driveImageUrl(file.id))
      .filter((url) => !seen.has(url))
      .map((image) => ({
        gallery_year_id: yearRecord.id,
        image,
        caption_en: "",
        caption_gu: "",
        alt_text: "",
        display_order: order++,
        published: true,
      }));

    for (let index = 0; index < fresh.length; index += 200) {
      await b44.entities.GalleryPhoto.bulkCreate(fresh.slice(index, index + 200));
    }

    if (!yearRecord.cover_image && files[0]) {
      await b44.entities.GalleryYear.update(yearRecord.id, {
        cover_image: driveImageUrl(files[0].id),
      });
    }

    return { added: fresh.length, total: files.length, yearId: yearRecord.id };
  });