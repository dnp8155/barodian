/** Thin Google Drive API helpers, called with an access token from the connector. */

const DRIVE_API = "https://www.googleapis.com/drive/v3/files";
const FOLDER_MIME = "application/vnd.google-apps.folder";

/** Public, renderable URL for one Drive file. */
export function driveImageUrl(fileId, width = 1600) {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`;
}

/** Reads a year (e.g. 2026) out of a folder name like "Ganesh Utsav 2026". */
export function driveYearFromName(name) {
  const match = String(name ?? "").match(/(?:19|20)\d{2}/);
  return match ? Number(match[0]) : null;
}

async function driveGet(accessToken, params) {
  const search = new URLSearchParams(params);
  const headers = {};
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  } else {
    search.set("key", process.env.GOOGLE_DRIVE_API_KEY || "AIzaSyDlj0Xa1Sjx0TvEVfsAe_x-O_qrA2BWS0g");
  }
  const response = await fetch(`${DRIVE_API}?${search}`, { headers });
  if (!response.ok) throw new Error(`Google Drive ${response.status}`);
  return await response.json();
}

export async function listDriveSubfolders(accessToken, parentId) {
  const data = await driveGet(accessToken, {
    q: `'${parentId}' in parents and mimeType = '${FOLDER_MIME}' and trashed = false`,
    fields: "files(id,name)",
    pageSize: "100",
    orderBy: "name",
  });
  return data.files ?? [];
}

/** Images inside one or more folders, paginated up to `maxPages` pages. */
export async function listDriveImages(accessToken, folderIds, maxPages = 12) {
  if (folderIds.length === 0) return [];
  const parents = folderIds.map((id) => `'${id}' in parents`).join(" or ");
  const files = [];
  let pageToken = "";

  for (let page = 0; page < maxPages; page += 1) {
    const params = {
      q: `(${parents}) and mimeType contains 'image/' and trashed = false`,
      fields: "files(id,name,parents),nextPageToken",
      pageSize: "300",
      orderBy: "name",
    };
    if (pageToken) params.pageToken = pageToken;
    const data = await driveGet(accessToken, params);
    files.push(...(data.files ?? []));
    pageToken = data.nextPageToken ?? "";
    if (!pageToken) break;
  }

  return files;
}

/** The public gallery renders Drive URLs without a token, so photos must be link-shared. */
export async function isPubliclyReadable(url) {
  const probe = await fetch(url, { headers: { Range: "bytes=0-0" } });
  return probe.ok || probe.status === 206;
}