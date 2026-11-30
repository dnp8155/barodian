import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles, Heart, Camera, Compass, Users, Drum, ArrowRight, ShieldCheck } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useLanguage } from "@/lib/LanguageContext";
import { ABOUT_DEFAULTS, ABOUT_SECTIONS } from "@/lib/about-defaults";
import { IMAGES } from "@/lib/images";
import { getAboutContent } from "@/lib/server-fns";

export const Route = createFileRoute("/_site/about")({
  loader: () => getAboutContent(),
  head: () => ({
    meta: [
      { title: "About Barodian — Preserving the Spirit & Devotion of Baroda" },
      {
        name: "description",
        content:
          "Barodian is the dedicated community archive preserving two decades of Vadodara's Ganpati celebrations, artisan craftsmanship, and vibrant traditions.",
      },
      { property: "og:title", content: "About Barodian — Celebrating Vadodara's Ganpati Legacy" },
    ],
    links: [{ rel: "canonical", href: "https://barodian.com/about" }],
  }),
  component: AboutPage,
});

const SECTION_IMAGES = {
  who: IMAGES.workshop,
  story: IMAGES.procession,
  vision: IMAGES.idolDetail,
};

const PILLARS = [
  {
    icon: Camera,
    title: "Living Photographic Memory",
    desc: "Over 3,800+ captured moments from 2006 to 2026, immortalising every mandap, visarjan, and procession.",
  },
  {
    icon: Users,
    title: "Honoring the Murtikars",
    desc: "Putting the spotlight on master sculptors who mould clay into the divine forms worshipped across the city.",
  },
  {
    icon: Drum,
    title: "The Sound of Vadodara",
    desc: "Celebrating traditional Dhol-Tasha pathaks and local DJ setups that fuel Baroda's unforgettable festival beats.",
  },
  {
    icon: ShieldCheck,
    title: "Freely Preserved for Generations",
    desc: "An independent, community-driven non-commercial archive built so no year of devotion is ever forgotten.",
  },
];

function AboutPage() {
  const content = Route.useLoaderData();
  const { lang, t, pick } = useLanguage();
  const defaults = ABOUT_DEFAULTS[lang] ?? ABOUT_DEFAULTS.en;

  const sections = ABOUT_SECTIONS.map((key) => ({
    key,
    title: pick(content, `${key}_title`) || defaults[`${key}_title`],
    body: pick(content, `${key}_body`) || defaults[`${key}_body`],
    image: SECTION_IMAGES[key] ?? null,
  }));

  return (
    <div className="bg-[#FAF7F2]">
      {/* Hero Header with Royal Ambience */}
      <section className="relative isolate overflow-hidden bg-[#2D1219]">
        <div className="absolute inset-0">
          <Image
            src={content?.hero_image || IMAGES.mandap}
            alt="Brass lamps and marigold garlands inside a traditional Ganpati mandap"
            className="h-full w-full object-cover brightness-[0.75]"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-[#230C12]/96 via-[#2D1219]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#230C12] via-[#230C12]/40 to-transparent" />
        <div className="absolute inset-0 mandana opacity-20 pointer-events-none" />

        <div className="relative mx-auto flex min-h-[58vh] max-w-[1440px] flex-col justify-end px-5 pb-16 pt-32 sm:px-8 lg:min-h-[64vh] lg:px-12 lg:pb-24">
          <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-[#D88A32]/40 bg-[#2D1219]/80 px-4 py-1.5 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-[#D88A32]" />
            <span className="eyebrow text-[#D88A32] font-semibold tracking-[0.24em]">
              {t("about.eyebrow")}
            </span>
          </div>

          <h1 className="mt-6 max-w-3xl font-display text-[2.75rem] leading-[1.05] tracking-[-0.02em] text-[#F8F4EC] sm:text-6xl lg:text-[4.2rem]">
            {t("about.title")}
          </h1>
          <p className="mt-5 max-w-2xl font-body text-[15px] leading-relaxed text-[#F1E7DA]/85 sm:text-lg">
            A digital sanctuary dedicated to Vadodara's rich cultural heartbeat — preserving 20 years of devotion, heritage, and the artisans who create it.
          </p>
        </div>
      </section>

      {/* Core Mission Banner / Quote */}
      <section className="border-b border-[#B99A65]/30 bg-gradient-to-r from-[#F4EEE2] via-[#FAF7F2] to-[#F4EEE2] py-14">
        <div className="mx-auto max-w-[1100px] px-5 text-center sm:px-8">
          <p className="font-display text-xl italic leading-relaxed text-[#702D38] sm:text-2xl lg:text-3xl">
            “Culture stays alive only when it is passionately remembered. Barodian exists so that no year of Baroda’s devotion quietly fades away.”
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <span className="h-px w-10 bg-[#D88A32]" />
            <span className="eyebrow font-semibold text-[#D88A32]">Our Core Belief</span>
            <span className="h-px w-10 bg-[#D88A32]" />
          </div>
        </div>
      </section>

      {/* Main Narrative Sections */}
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-24">
        <div className="space-y-24 lg:space-y-32">
          {sections.map((section, index) => {
            const reversed = index % 2 === 1;
            const paragraphs = String(section.body).split(/\n{2,}/);

            return (
              <section
                key={section.key}
                className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16"
              >
                {section.image ? (
                  <div className={`lg:col-span-5 ${reversed ? "lg:order-2 lg:col-start-8" : ""}`}>
                    <div className="group relative overflow-hidden rounded-2xl border-2 border-[#B99A65]/40 bg-[#FAF6EE] p-2.5 shadow-xl transition-all duration-500 hover:border-[#D88A32]">
                      <div className="overflow-hidden rounded-xl">
                        <Image
                          src={section.image}
                          alt={section.title}
                          className="aspect-[4/5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <div className="absolute inset-0 rounded-2xl bg-gradient-to-t from-[#260C12]/40 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </div>
                  </div>
                ) : null}

                <div
                  className={`${
                    section.image
                      ? "lg:col-span-6"
                      : "mx-auto max-w-3xl rounded-2xl border border-[#B99A65]/35 bg-white/70 p-8 text-center shadow-lg sm:p-12 lg:col-span-12"
                  } ${reversed ? "lg:order-1" : ""}`}
                >
                  <div className="inline-flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#702D38] text-[11px] font-bold text-[#F8F4EC]">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="eyebrow font-semibold text-[#D88A32]">Barodian Chapter</span>
                  </div>

                  <h2 className="mt-4 font-display text-[2rem] leading-[1.15] text-[#702D38] sm:text-4xl">
                    {section.title}
                  </h2>

                  <div className="editorial-prose mt-6 space-y-4">
                    {paragraphs.map((paragraph, i) => (
                      <p key={i} className="text-[15px] leading-relaxed text-foreground/75 sm:text-base">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* 4 Pillars Grid */}
        <section className="mt-28 rounded-2xl border border-[#B99A65]/35 bg-gradient-to-b from-white to-[#F5EFE6] p-8 shadow-xl sm:p-12 lg:p-16">
          <div className="text-center">
            <span className="eyebrow font-semibold text-[#D88A32]">Why It Matters</span>
            <h3 className="mt-3 font-display text-3xl font-bold text-[#702D38] sm:text-4xl">
              What We Stand For
            </h3>
            <p className="mx-auto mt-3 max-w-xl font-body text-sm text-foreground/65">
              Barodian is more than just photos — it is an active movement to document and celebrate the people who make Vadodara magical.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  className="group rounded-xl border border-[#B99A65]/25 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D88A32] hover:shadow-lg"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#702D38]/10 text-[#702D38] transition-colors group-hover:bg-[#702D38] group-hover:text-[#F8F4EC]">
                    <Icon className="h-6 w-6" />
                  </div>
                  <h4 className="mt-5 font-display text-lg font-bold text-[#702D38]">
                    {pillar.title}
                  </h4>
                  <p className="mt-2 font-body text-xs leading-relaxed text-foreground/65 sm:text-[13px]">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Call to Action Banner */}
        <div className="mt-24 rounded-2xl bg-[#702D38] p-10 text-center text-[#F8F4EC] shadow-2xl sm:p-14 lg:p-16">
          <span className="eyebrow text-[#D88A32]">Begin the Journey</span>
          <h3 className="mt-4 font-display text-3xl font-bold sm:text-4xl lg:text-5xl">
            Explore Two Decades of Devotion
          </h3>
          <p className="mx-auto mt-4 max-w-xl font-body text-sm text-[#F1E7DA]/80 sm:text-base">
            Take a walk down Vadodara's historic streets. Relive the grand celebrations from 2006 to 2026.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-4 sm:flex-row sm:items-center">
            <Link
              to="/gallery"
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-lg bg-[#D88A32] px-8 font-display text-xs font-semibold uppercase tracking-[0.2em] text-[#2D1219] shadow-lg transition-all duration-300 hover:bg-[#e69840] hover:scale-105"
            >
              <span>{t("about.cta")}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex min-h-[50px] items-center justify-center rounded-lg border border-[#F8F4EC]/40 bg-white/5 px-8 font-display text-xs font-medium uppercase tracking-[0.2em] text-[#F8F4EC] transition-all duration-300 hover:bg-white/15"
            >
              Contribute a Memory
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}