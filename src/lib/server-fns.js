import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import {
  driveImageUrl,
  driveYearFromName,
  isPubliclyReadable,
  listDriveImages,
  listDriveSubfolders,
} from "@/lib/drive-api";
import { galleryFromDrive } from "@/lib/gallery-data";

export const getServerInfo = createServerFn({ method: "GET" }).handler(async () => ({
  renderedAt: new Date().toISOString(),
}));

const DIRECTORY_ENTITIES = {
  murtikar: "Murtikar",
  "dhol-tasha": "DholTasha",
  dj: "DjService",
};

const asItems = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

const PHOTO_PAGE_SIZE = 24;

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

const yearMeta = (records, entry) => {
  const record = records.find((item) => Number(item.year) === entry.year) ?? null;
  return {
    id: entry.id,
    year: entry.year,
    title_en: record?.title_en || `${entry.year} Ganpati Utsav`,
    title_gu: record?.title_gu || `${entry.year} ગણપતિ ઉત્સવ`,
    description_en: record?.description_en || "",
    description_gu: record?.description_gu || "",
    cover_image: entry.cover || entry.photos[0]?.image || "",
    cover_thumb: entry.coverThumb || entry.cover || "",
    published: true,
    photo_count: entry.photos.length,
  };
};

/** Every year folder in the Drive archive, newest first, with a photo count each. */
export const getGalleryYears = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b44 = context.getBase44();
  const [drive, yearPage] = await Promise.all([
    galleryFromDrive(b44),
    b44.entities.GalleryYear.list({ sort: "-year", limit: 300 }),
  ]);
  if (!drive) return { years: [], totalPhotos: 0 };

  const records = asItems(yearPage);
  return {
    years: drive.years.map((entry) => yearMeta(records, entry)),
    totalPhotos: drive.total,
  };
});

/** One year folder plus its first page of photographs. */
export const getGalleryYear = createServerFn({ method: "GET" })
  .validator((input) => z.object({ yearId: z.string().min(1).max(64) }).parse(input))
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const drive = await galleryFromDrive(b44);
    if (!drive) return null;

    const entry = drive.years.find((year) => year.id === data.yearId);
    if (!entry) return null;

    const records = asItems(await b44.entities.GalleryYear.filter({ year: entry.year }, { limit: 1 }));

    return {
      year: yearMeta(records, entry),
      photos: entry.photos.slice(0, PHOTO_PAGE_SIZE).map((photo, index) => ({
        id: `${entry.id}-${index}`,
        image: photo.image,
        thumb: photo.thumb,
        caption_en: "",
        caption_gu: "",
        alt_text: "",
      })),
      nextCursor: entry.photos.length > PHOTO_PAGE_SIZE ? String(PHOTO_PAGE_SIZE) : null,
      total: entry.photos.length,
    };
  });

/** The next batch of a year's photographs, so every photo in the archive is reachable. */
export const getGalleryPhotos = createServerFn({ method: "GET" })
  .validator((input) =>
    z.object({ yearId: z.string().min(1).max(64), cursor: z.string().min(1).max(1024) }).parse(input)
  )
  .handler(async ({ context, data }) => {
    const b44 = context.getBase44();
    const drive = await galleryFromDrive(b44);
    if (!drive) return { photos: [], nextCursor: null };

    const entry = drive.years.find((year) => year.id === data.yearId);
    if (!entry) return { photos: [], nextCursor: null };

    const offset = Number(data.cursor) || 0;
    const next = offset + PHOTO_PAGE_SIZE;
    return {
      photos: entry.photos.slice(offset, next).map((photo, index) => ({
        id: `${entry.id}-${offset + index}`,
        image: photo.image,
        thumb: photo.thumb,
        caption_en: "",
        caption_gu: "",
        alt_text: "",
      })),
      nextCursor: next < entry.photos.length ? String(next) : null,
    };
  });

/** Everything the homepage needs: the featured years and directory profiles. */
export const getHomepageFeeds = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const b44 = context.getBase44();
  const [homepage, yearPage, drive, murtikars, dhol, dj] = await Promise.all([
    firstRecord(b44, "HomepageContent"),
    b44.entities.GalleryYear.list({ sort: "-year", limit: 300 }),
    galleryFromDrive(b44),
    b44.entities.Murtikar.filter({ is_published: true }, { limit: 12 }),
    b44.entities.DholTasha.filter({ is_published: true }, { limit: 12 }),
    b44.entities.DjService.filter({ is_published: true }, { limit: 12 }),
  ]);

  const records = asItems(yearPage);
  const allYears = (drive?.years ?? []).map((entry) => yearMeta(records, entry));

  const featuredIds = homepage?.featured_year_ids ?? [];
  const featuredYears = new Set(
    featuredIds
      .map((id) => records.find((record) => record.id === id)?.year)
      .filter(Boolean)
      .map(Number)
  );
  const chosen = featuredYears.size
    ? allYears.filter((year) => featuredYears.has(year.year))
    : allYears.slice(0, 8);

  const pick = (ids, items) => {
    const sorted = [...asItems(items)].sort(byFeaturedThenName);
    if (!ids?.length) return sorted.slice(0, 3);
    const set = ids;
    return sorted.filter((item) => set.includes(item.id)).slice(0, 3);
  };

  return {
    years: chosen,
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
      image: driveImageUrl(file.id),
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