import { Link } from "@tanstack/react-router";
import { Camera, Calendar, Sparkles, Drum, Users } from "lucide-react";
import { useLanguage } from "@/lib/LanguageContext";

export function YearStrip({ years = [] }) {
  const { t } = useLanguage();
  if (!years || years.length === 0) return null;

  return (
    <div className="relative z-20 -mt-10 mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <div className="rounded-xl border border-[#B99A65]/35 bg-[#FAF7F2]/95 p-4 shadow-xl backdrop-blur-md sm:p-5 lg:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#702D38] text-[#F8F4EC]">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-semibold tracking-wider text-[#702D38] uppercase sm:text-base">
                  {t("strip.title")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#D88A32]/15 px-2 py-0.5 text-[10px] font-medium text-[#D88A32]">
                  <Sparkles className="h-2.5 w-2.5" /> {t("strip.badge")}
                </span>
              </div>
              <p className="font-body text-xs text-foreground/60">
                {t("strip.subtitle")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 no-scrollbar sm:gap-2.5">
            {years.slice(0, 10).map((item) => (
              <Link
                key={item.id}
                to="/gallery/$yearId"
                params={{ yearId: item.id }}
                className="group relative flex shrink-0 items-center gap-1.5 rounded-lg border border-[#B99A65]/30 bg-white/80 px-3.5 py-2 font-display text-xs font-medium text-[#702D38] transition-all duration-300 hover:border-[#702D38] hover:bg-[#702D38] hover:text-[#F8F4EC] hover:shadow-md sm:px-4 sm:text-sm"
              >
                <span>{item.year}</span>
                {item.photo_count > 0 && (
                  <span className="rounded-full bg-[#702D38]/10 px-1.5 py-0.2 text-[9px] text-[#702D38] transition-colors group-hover:bg-white/20 group-hover:text-white">
                    {item.photo_count}
                  </span>
                )}
              </Link>
            ))}
            <Link
              to="/gallery"
              className="shrink-0 rounded-lg bg-[#D88A32] px-4 py-2 font-display text-xs font-medium text-[#F8F4EC] transition-all duration-300 hover:bg-[#b87022] hover:shadow-md sm:text-sm"
            >
              {t("strip.allYears")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function QuickStats() {
  const { t } = useLanguage();
  const stats = [
    {
      icon: Camera,
      value: t("stats.photosVal"),
      label: t("stats.photosLabel"),
      sub: t("stats.photosSub"),
    },
    {
      icon: Calendar,
      value: t("stats.yearsVal"),
      label: t("stats.yearsLabel"),
      sub: t("stats.yearsSub"),
    },
    {
      icon: Users,
      value: t("stats.murtikarsVal"),
      label: t("stats.murtikarsLabel"),
      sub: t("stats.murtikarsSub"),
    },
    {
      icon: Drum,
      value: t("stats.soundVal"),
      label: t("stats.soundLabel"),
      sub: t("stats.soundSub"),
    },
  ];

  return (
    <div className="mx-auto mt-12 max-w-[1440px] px-5 sm:px-8 lg:px-12">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={idx}
              className="group relative overflow-hidden rounded-xl border border-[#B99A65]/25 bg-gradient-to-b from-[#FDFBF7] to-[#F5EFE6] p-4 transition-all duration-300 hover:-translate-y-1 hover:border-[#D88A32]/60 hover:shadow-lg sm:p-5"
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-2xl font-bold tracking-tight text-[#702D38] sm:text-3xl">
                  {s.value}
                </span>
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#702D38]/10 text-[#702D38] transition-colors group-hover:bg-[#702D38] group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="mt-2 font-display text-sm font-semibold text-foreground/80 sm:text-base">
                {s.label}
              </p>
              <p className="font-body text-[11px] text-foreground/50 sm:text-xs">
                {s.sub}
              </p>
              <div className="mt-3 h-0.5 w-8 bg-[#D88A32]/40 transition-all duration-500 group-hover:w-full group-hover:bg-[#D88A32]" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
