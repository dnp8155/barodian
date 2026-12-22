import { createFileRoute } from "@tanstack/react-router";

const SITE_URL = "https://barodian.com";

const STATIC_PATHS = ["/", "/gallery", "/murtikars", "/dhol-tasha", "/dj", "/about", "/contact"];

const asItems = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

const entry = (loc, lastmod) =>
  `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${String(lastmod).slice(0, 10)}</lastmod>` : ""}</url>`;

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ context }) => {
        const b44 = context.getBase44();
        const [years, murtikars, dhol, dj] = await Promise.all([
          b44.entities.GalleryYear.filter({ published: true }, { limit: 200 }),
          b44.entities.Murtikar.filter({ is_published: true }, { limit: 500 }),
          b44.entities.DholTasha.filter({ is_published: true }, { limit: 500 }),
          b44.entities.DjService.filter({ is_published: true }, { limit: 500 }),
        ]);

        const urls = [
          ...STATIC_PATHS.map((path) => entry(`${SITE_URL}${path}`)),
          ...asItems(years).map((year) => entry(`${SITE_URL}/gallery/${year.id}`, year.updated_date)),
          ...asItems(murtikars).map((item) => entry(`${SITE_URL}/murtikars/${item.id}`, item.updated_date)),
          ...asItems(dhol).map((item) => entry(`${SITE_URL}/dhol-tasha/${item.id}`, item.updated_date)),
          ...asItems(dj).map((item) => entry(`${SITE_URL}/dj/${item.id}`, item.updated_date)),
        ];

        const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;

        return new Response(body, {
          headers: {
            "content-type": "application/xml; charset=utf-8",
            "cache-control": "public, s-maxage=3600",
          },
        });
      },
    },
  },
});