import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";
import { useLanguage } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

export function YearCard({ year, photoCount = 0, offset = false }) {
  const { t } = useLanguage();
  const covered = Boolean(year.cover_image);

  return (
    <Link
      to="/gallery/$yearId"
      params={{ yearId: year.id }}
      aria-label={`Explore Ganpati memories from ${year.year}`}
      className={cn("group block", offset && "lg:mt-12")}
    >
      <div className="relative overflow-hidden rounded-xl border border-[#B99A65]/35 bg-[#FAF6EE] shadow-sm transition-all duration-500 hover:-translate-y-1.5 hover:border-[#D88A32] hover:shadow-2xl">
        <div className="aspect-[3/4] w-full overflow-hidden bg-[#EFE8DA]">
          {covered ? (
            <Image
              src={year.cover_image}
              alt={`Ganpati celebration in ${year.year}`}
              loading="lazy"
              thumbWidth={600}
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108 group-hover:brightness-105"
            />
          ) : (
            <div className="mandana h-full w-full opacity-60" aria-hidden="true" />
          )}
        </div>

        {/* Dynamic Dark Gradient with warm glow */}
        {covered && (
          <div className="absolute inset-0 bg-gradient-to-t from-[#260C12]/90 via-[#260C12]/30 to-transparent transition-opacity duration-500 group-hover:from-[#260C12]/95" />
        )}

        <div className="absolute inset-0 flex flex-col justify-between p-5">
          <div className="flex items-center justify-between">
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[10px] font-medium tracking-wider uppercase backdrop-blur-md transition-colors",
                covered
                  ? "bg-black/35 text-[#F8F4EC]/90 group-hover:bg-[#D88A32] group-hover:text-[#2D1219]"
                  : "bg-[#702D38]/10 text-primary"
              )}
            >
              {photoCount > 0
                ? `${photoCount} ${photoCount === 1 ? t("common.photo") : t("common.photos")}`
                : t("archive.comingSoon")}
            </span>
          </div>

          <div>
            <span
              className={cn(
                "font-display text-3xl font-bold tracking-tight sm:text-4xl",
                covered ? "text-[#F8F4EC] drop-shadow-md" : "text-primary"
              )}
            >
              {year.year}
            </span>
            <div className="mt-2.5 flex items-center gap-2">
              <span className="block h-0.5 w-8 bg-[#D88A32] transition-all duration-500 group-hover:w-16" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#D88A32] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {t("yearCard.viewArchive")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}