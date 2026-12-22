import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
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
      className={cn("group block", offset && "lg:mt-14")}
    >
      <div className="lift relative overflow-hidden border border-gold/40 bg-[#F1E9DA] transition-colors duration-500 group-hover:border-primary/50">
        <div className="aspect-[3/4] w-full overflow-hidden">
          {covered ? (
            <Image
              src={year.cover_thumb || year.cover_image}
              alt={`Ganpati celebration in ${year.year}`}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.07]"
            />
          ) : (
            <div className="mandana h-full w-full opacity-70" aria-hidden="true" />
          )}
        </div>

        {covered && <div className="absolute inset-0 bg-gradient-to-t from-[#37161D]/70 via-transparent to-transparent" />}

        <div className="absolute inset-0 flex flex-col justify-between p-5">
          <span className={cn("eyebrow", covered ? "text-[#F8F4EC]/70" : "text-primary/40")}>
            {photoCount > 0
              ? `${photoCount} ${photoCount === 1 ? t("common.photo") : t("common.photos")}`
              : t("archive.comingSoon")}
          </span>
          <div className="flex items-end justify-between gap-3">
            <div>
              <span
                className={cn(
                  "font-display text-3xl tracking-tight sm:text-4xl",
                  covered ? "text-[#F8F4EC]" : "text-primary"
                )}
              >
                {year.year}
              </span>
              <span className="mt-3 block h-px w-8 bg-[#D88A32] transition-all duration-500 group-hover:w-16" />
            </div>
            <ArrowUpRight
              className={cn(
                "h-4 w-4 -translate-x-1 translate-y-1 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100",
                covered ? "text-[#F8F4EC]" : "text-primary"
              )}
              strokeWidth={1.5}
            />
          </div>
        </div>
      </div>
    </Link>
  );
}