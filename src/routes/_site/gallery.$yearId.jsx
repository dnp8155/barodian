import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Search } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Lightbox } from "@/components/gallery/Lightbox";
import { useLanguage } from "@/lib/LanguageContext";
import { getGalleryPhotos, getGalleryYear } from "@/lib/server-fns";

export const Route = createFileRoute("/_site/gallery/$yearId")({
  loader: ({ params }) => getGalleryYear({ data: { yearId: params.yearId } }),
  head: ({ loaderData }) => {
    const year = loaderData?.year;
    const title = year ? `${year.year} Ganpati Memories — Barodian` : "Gallery — Barodian";
    const meta = [
      { title },
      {
        name: "description",
        content: year
          ? `Photographs from the ${year.year} Ganpati celebrations in Vadodara, preserved in the Barodian archive.`
          : "The Barodian Ganpati archive.",
      },
      { property: "og:title", content: title },
    ];
    if (year?.cover_image) meta.push({ property: "og:image", content: year.cover_image });
    return { meta };
  },
  component: YearPage,
});

function YearPage() {
  const data = Route.useLoaderData();
  const loadMore = useServerFn(getGalleryPhotos);
  const { t, pick } = useLanguage();
  const [photos, setPhotos] = useState(data?.photos ?? []);
  const [cursor, setCursor] = useState(data?.nextCursor ?? null);
  const [loading, setLoading] = useState(false);
  const [openIndex, setOpenIndex] = useState(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setPhotos(data?.photos ?? []);
    setCursor(data?.nextCursor ?? null);
  }, [data]);

  if (!data) {
    return (
      <div className="mx-auto max-w-[1440px] px-5 py-24 sm:px-8 lg:px-12">
        <p className="font-display text-2xl text-primary">{t("gallery.yearMissing")}</p>
        <Link to="/gallery" className="link-underline mt-8">
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          {t("gallery.backToArchive")}
        </Link>
      </div>
    );
  }

  const { year, total } = data;
  const title = pick(year, "title") || String(year.year);
  const description = pick(year, "description");

  const handleLoadMore = async () => {
    if (!cursor || loading) return;
    setLoading(true);
    try {
      const page = await loadMore({ data: { yearId: year.id, cursor } });
      setPhotos((previous) => [...previous, ...page.photos]);
      setCursor(page.nextCursor);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
      <Link to="/gallery" className="inline-flex items-center gap-2 font-body text-[10px] uppercase tracking-[0.2em] text-foreground/50 transition-colors hover:text-primary">
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        {t("gallery.backToArchive")}
      </Link>

      <div className="mt-10">
        <p className="eyebrow text-[#D88A32]">{t("gallery.eyebrow")}</p>
        <h1 className="mt-4 font-display text-[2.4rem] leading-[1.05] tracking-[-0.01em] text-primary sm:text-6xl lg:text-[4.2rem]">
          {title}
        </h1>
        {description && <p className="mt-6 max-w-2xl font-body text-[15px] leading-[1.85] text-foreground/65 sm:text-base">{description}</p>}
        <p className="mt-6 eyebrow text-foreground/40">
          {total} {total === 1 ? t("common.photo") : t("common.photos")}
        </p>
      </div>

      {year.cover_image && (
        <div className="mt-10 overflow-hidden">
          <Image src={year.cover_image} alt={`${year.year} cover photograph`} className="h-[42vh] w-full object-cover sm:h-[58vh]" />
        </div>
      )}

      {photos.length === 0 ? (
        <p className="mt-16 border-t border-gold/40 pt-10 font-display text-xl leading-relaxed text-primary/55">
          {t("gallery.noPhotos")}
        </p>
      ) : (
        <>
          <div className="mt-10 flex flex-col gap-4 border-y border-gold/40 py-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="eyebrow text-foreground/45">
              {photos.filter((p) => {
                const q = query.trim().toLowerCase();
                if (!q) return true;
                return [p.caption_en, p.caption_gu, p.alt_text].filter(Boolean).join(" ").toLowerCase().includes(q);
              }).length}{" "}
              {t("common.photos")}
            </span>
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/35" strokeWidth={1.5} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("gallery.searchPlaceholder")}
                aria-label={t("gallery.searchPlaceholder")}
                className="w-full border-b border-gold/50 bg-transparent py-2 pl-6 pr-2 font-body text-sm text-foreground placeholder:text-foreground/35 focus:border-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {photos
              .filter((p) => {
                const q = query.trim().toLowerCase();
                if (!q) return true;
                return [p.caption_en, p.caption_gu, p.alt_text].filter(Boolean).join(" ").toLowerCase().includes(q);
              })
              .map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => setOpenIndex(index)}
                className="group relative block overflow-hidden rounded-xl border border-gold/30 bg-[#F1E9DA] shadow-sm transition-all duration-400 hover:-translate-y-1.5 hover:border-[#D88A32] hover:shadow-xl"
                aria-label={`Open photograph ${index + 1}`}
              >
                <Image
                  src={photo.image}
                  alt={
                    photo.alt_text ||
                    pick(photo, "caption") ||
                    `Ganpati Utsav ${year.year}, Vadodara — photograph ${index + 1}`
                  }
                  loading="lazy"
                  thumbWidth={600}
                  className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-108 group-hover:brightness-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="absolute inset-x-0 bottom-0 p-3.5 text-left opacity-0 transition-all duration-300 group-hover:opacity-100 group-hover:translate-y-0 translate-y-2">
                  <p className="font-display text-xs text-[#F8F4EC] line-clamp-1">
                    {pick(photo, "caption") || `${year.year} Celebration`}
                  </p>
                  <span className="mt-1 inline-flex items-center gap-1 font-body text-[9px] font-semibold uppercase tracking-wider text-[#D88A32]">
                    Expand Photo ↗
                  </span>
                </div>
              </button>
            ))}
          </div>

          {cursor && (
            <div className="mt-12 flex flex-col items-center gap-3">
              <button type="button" onClick={handleLoadMore} disabled={loading} className="btn-outline">
                {loading ? t("common.loading") : t("gallery.loadMore")}
              </button>
              <p className="eyebrow text-foreground/40">
                {photos.length} / {total}
              </p>
            </div>
          )}
        </>
      )}

      {openIndex !== null && (
        <Lightbox photos={photos} index={openIndex} onClose={() => setOpenIndex(null)} onNavigate={setOpenIndex} />
      )}
    </div>
  );
}