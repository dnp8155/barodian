import { Link } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useLanguage } from "@/lib/LanguageContext";
import { IMAGES } from "@/lib/images";

export function Hero({ content }) {
  const { t, pick } = useLanguage();
  const title = pick(content, "hero_title") || t("hero.title");
  const words = title.trim().split(" ");
  const last = words.length > 1 ? words.pop() : "";
  const lead = words.join(" ");
  const image = content?.hero_image || IMAGES.hero;

  return (
    <section className="relative isolate overflow-hidden bg-[#2D1219]">
      {/* Background Image with slow cinematic scale */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="h-full w-full animate-pulse-subtle scale-105 transition-transform duration-1000">
          <Image
            src={image}
            alt="A decorated Ganpati idol inside a mandap during a Baroda celebration"
            className="h-full w-full object-cover brightness-[0.88]"
            focalPointX={0.6}
            focalPointY={0.45}
          />
        </div>
      </div>

      {/* Multi-layer Royal Gradients for Depth */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#230C12]/96 via-[#2D1219]/75 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#230C12] via-[#230C12]/40 to-black/30" />
      <div className="absolute inset-0 mandana opacity-20 pointer-events-none" />

      {/* Hero Content */}
      <div className="relative mx-auto flex min-h-[78vh] max-w-[1440px] flex-col justify-end px-5 pb-20 pt-28 sm:px-8 lg:min-h-[90vh] lg:justify-center lg:px-12 lg:pb-32">
        <div className="max-w-3xl">
          {/* Eyebrow Pill with subtle float animation */}
          <div className="animate-float inline-flex items-center gap-2.5 rounded-full border border-[#D88A32]/40 bg-[#2D1219]/80 px-4 py-1.5 backdrop-blur-md shadow-lg shadow-[#D88A32]/10">
            <Sparkles className="h-3.5 w-3.5 text-[#D88A32] animate-spin-slow" />
            <span className="eyebrow text-[#D88A32] font-semibold tracking-[0.24em]">
              {pick(content, "hero_eyebrow") || t("hero.eyebrow")}
            </span>
          </div>

          {/* Grand Heading */}
          <h1 className="mt-6 font-display text-[2.75rem] leading-[1.04] tracking-[-0.02em] text-[#F8F4EC] sm:text-6xl lg:text-[4.75rem]">
            {lead}{" "}
            {last && (
              <span className="relative inline-block italic text-[#D88A32] drop-shadow-[0_2px_12px_rgba(216,138,50,0.4)]">
                {last}
              </span>
            )}
          </h1>

          {/* Description */}
          <p className="mt-6 max-w-2xl font-body text-[15px] leading-[1.9] text-[#F1E7DA]/85 sm:text-lg">
            {pick(content, "hero_description") || t("hero.desc")}
          </p>

          {/* Action CTAs */}
          <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:items-center">
            <Link
              to="/gallery"
              className="group inline-flex min-h-[52px] items-center justify-center gap-3 rounded-lg bg-[#D88A32] px-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#2D1219] shadow-lg shadow-[#D88A32]/25 transition-all duration-300 hover:scale-[1.02] hover:bg-[#e69840] hover:shadow-xl sm:text-sm"
            >
              <span>{pick(content, "hero_cta_primary") || t("hero.cta1")}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
            <Link
              to="/about"
              className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-lg border border-[#F8F4EC]/40 bg-white/5 px-8 font-display text-xs font-medium uppercase tracking-[0.2em] text-[#F8F4EC] backdrop-blur-sm transition-all duration-300 hover:border-[#F8F4EC] hover:bg-white/15 sm:text-sm"
            >
              {pick(content, "hero_cta_secondary") || t("hero.cta2")}
            </Link>
          </div>
        </div>
      </div>

      {/* Decorative Est Badge */}
      <div className="absolute bottom-14 right-8 hidden items-center gap-3 rounded-full border border-white/15 bg-black/30 px-4 py-2 backdrop-blur-md lg:flex">
        <span className="h-1.5 w-1.5 rounded-full bg-[#D88A32]" />
        <span className="eyebrow text-[#F8F4EC]/75">{t("hero.est")}</span>
      </div>
    </section>
  );
}