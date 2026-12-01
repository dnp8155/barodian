import { useState } from "react";
import { Search } from "lucide-react";
import { PageIntro } from "@/components/site/PageIntro";
import { DirectoryTile } from "@/components/site/DirectoryTile";
import { useLanguage } from "@/lib/LanguageContext";

const searchableText = (item) =>
  [
    item.name_en,
    item.name_gu,
    item.city,
    item.address_en,
    item.address_gu,
    item.description_en,
    item.description_gu,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

export function DirectoryListing({ eyebrow, title, description, items, emptyText, to }) {
  const { t } = useLanguage();
  const [query, setQuery] = useState("");
  const [selectedCity, setSelectedCity] = useState("ALL");

  const cities = Array.from(
    new Set(items.map((item) => (item.city || "").trim()).filter(Boolean))
  ).sort();

  const needle = query.trim().toLowerCase();
  const shown = items.filter((item) => {
    const matchesCity = selectedCity === "ALL" || (item.city || "").trim() === selectedCity;
    const matchesQuery = !needle || searchableText(item).includes(needle);
    return matchesCity && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
      <PageIntro eyebrow={eyebrow} title={title} description={description} />

      <div className="mt-12 flex flex-col gap-4 border-y border-gold/40 py-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="eyebrow text-foreground/45">
          {shown.length} {shown.length === 1 ? t("common.profile") : t("common.profiles")}
        </span>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-foreground/35" strokeWidth={1.5} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("common.search")}
            aria-label={t("common.search")}
            className="w-full border-b border-gold/50 bg-transparent py-2 pl-6 pr-2 font-body text-sm text-foreground placeholder:text-foreground/35 focus:border-primary focus:outline-none"
          />
        </div>
      </div>

      {cities.length > 1 && (
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCity("ALL")}
            className={`rounded-full px-3.5 py-1.5 font-body text-xs transition-colors ${
              selectedCity === "ALL"
                ? "bg-[#702D38] text-[#F8F4EC]"
                : "border border-gold/40 bg-white/60 text-foreground/70 hover:border-[#702D38]"
            }`}
          >
            {t("directory.allAreas")}
          </button>
          {cities.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`rounded-full px-3.5 py-1.5 font-body text-xs transition-colors ${
                selectedCity === city
                  ? "bg-[#702D38] text-[#F8F4EC]"
                  : "border border-gold/40 bg-white/60 text-foreground/70 hover:border-[#702D38]"
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <p className="mt-14 max-w-xl font-display text-xl leading-relaxed text-primary/55">{emptyText}</p>
      ) : shown.length === 0 ? (
        <p className="mt-14 max-w-xl font-display text-xl leading-relaxed text-primary/55">{t("common.noMatch")}</p>
      ) : (
        <div className="mt-12 grid gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((item) => (
            <DirectoryTile key={item.id} item={item} to={to} />
          ))}
        </div>
      )}
    </div>
  );
}