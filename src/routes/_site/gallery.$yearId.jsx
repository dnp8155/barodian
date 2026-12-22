import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft } from "lucide-react";
import { Image } from "@/components/ui/image";
import { Lightbox } from "@/components/gallery/Lightbox";
import { Reveal } from "@/components/site/Reveal";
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
        <Reveal className="mt-10 overflow-hidden" y={34}>
          <div className="img-warm overflow-hidden">
            <Image
              src={year.cover_image}
              alt={`${year.year} cover photograph`}
              className="h-[42vh] w-full object-cover sm:h-[58vh]"
            />
          </div>
        </Reveal>
      )}

      {photos.length === 0 ? (
        <p className="mt-16 border-t border-gold/40 pt-10 font-display text-xl leading-relaxed text-primary/55">
          {t("gallery.noPhotos")}
        </p>
      ) : (
        <>
          <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {photos.map((photo, index) => (
              <Reveal key={photo.id} delay={(index % 8) * 50} y={22}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(index)}
                  className="group relative block w-full overflow-hidden bg-[#F1E9DA]"
                  aria-label={`Open photograph ${index + 1}`}
                >
                  <div className="shimmer">
                    <Image
                      src={photo.thumb || photo.image}
                      alt={
                        photo.alt_text ||
                        pick(photo, "caption") ||
                        `Ganpati Utsav ${year.year}, Vadodara — photograph ${index + 1}`
                      }
                      loading={index < 8 ? "eager" : "lazy"}
                      decoding="async"
                      className="aspect-[4/5] w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"
                    />
                  </div>
                  <span className="pointer-events-none absolute inset-0 bg-[#4A2029]/0 transition-colors duration-500 group-hover:bg-[#4A2029]/10" />
                </button>
              </Reveal>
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