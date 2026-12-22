import { createFileRoute } from "@tanstack/react-router";

const FILE_ID = /^[a-zA-Z0-9_-]{10,120}$/;
const WIDTH = /^\d{2,4}$/;
const CACHE = "public, max-age=604800, s-maxage=2592000, stale-while-revalidate=86400";

/**
 * Streams one photograph from the site owner's Google Drive. Grids ask for a
 * resized copy, which is a fraction of the original's size, so pages paint in a
 * moment instead of pulling full-resolution files. If Drive refuses to resize,
 * the original is streamed instead.
 */
export const Route = createFileRoute("/api/public-routes/gallery-image")({
  server: {
    handlers: {
      GET: async ({ request, context }) => {
        const params = new URL(request.url).searchParams;
        const id = params.get("id") ?? "";
        if (!FILE_ID.test(id)) return new Response("Bad request", { status: 400 });

        const requested = params.get("w") ?? "";
        const width = WIDTH.test(requested) ? Math.min(Math.max(Number(requested), 100), 1600) : 1200;

        const b44 = context.getBase44();
        let accessToken = null;
        try {
          const conn = await b44.asServiceRole?.connectors?.getConnection?.("googledrive");
          accessToken = conn?.accessToken ?? null;
        } catch {
          accessToken = null;
        }
        const authorization = accessToken ? { Authorization: `Bearer ${accessToken}` } : {};

        const resized = await fetch(`https://drive.google.com/thumbnail?id=${id}&sz=w${width}`, {
          headers: authorization,
        });
        const resizedType = resized.headers.get("content-type") ?? "";
        if (resized.ok && resizedType.startsWith("image/")) {
          return new Response(resized.body, {
            headers: { "content-type": resizedType, "cache-control": CACHE },
          });
        }

        const apiKey = process.env.GOOGLE_DRIVE_API_KEY || "AIzaSyDlj0Xa1Sjx0TvEVfsAe_x-O_qrA2BWS0g";
        const mediaUrl = accessToken
          ? `https://www.googleapis.com/drive/v3/files/${id}?alt=media`
          : `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${apiKey}`;
        const upstream = await fetch(mediaUrl, { headers: authorization });
        if (!upstream.ok) return new Response("Not found", { status: upstream.status });

        return new Response(upstream.body, {
          headers: {
            "content-type": upstream.headers.get("content-type") ?? "image/jpeg",
            "cache-control": CACHE,
          },
        });
      },
    },
  },
});