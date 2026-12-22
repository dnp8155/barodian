import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { LanguageSwitch } from "@/components/site/LanguageSwitch";
import { useLanguage } from "@/lib/LanguageContext";
import { cn } from "@/lib/utils";

export const NAV_LINKS = [
  { to: "/", key: "nav.home" },
  { to: "/gallery", key: "nav.gallery" },
  { to: "/murtikars", key: "nav.murtikars" },
  { to: "/dhol-tasha", key: "nav.dhol" },
  { to: "/dj", key: "nav.dj" },
  { to: "/about", key: "nav.about" },
  { to: "/contact", key: "nav.contact" },
];

const isActive = (pathname, to) => (to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(`${to}/`));

export function Header() {
  const { t } = useLanguage();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b backdrop-blur-md transition-all duration-500",
        scrolled
          ? "border-gold/45 bg-[#F8F4EC]/90 shadow-[0_10px_30px_-24px_rgba(74,32,41,0.55)] backdrop-blur-xl"
          : "border-gold/30 bg-[#F8F4EC]/95"
      )}
    >
      <div
        className={cn(
          "mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-5 transition-[height] duration-500 ease-out sm:px-8 lg:px-12",
          scrolled ? "h-[58px] lg:h-[68px]" : "h-[68px] lg:h-[84px]"
        )}
      >
        <Link to="/" aria-label="Barodian — home" className="group shrink-0">
          <span className="block font-display text-[17px] tracking-[0.32em] text-primary sm:text-[20px]">BARODIAN</span>
          <span className="mt-1.5 block h-px w-full bg-gold/50 transition-colors duration-500 group-hover:bg-gold" />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              aria-current={isActive(pathname, link.to) ? "page" : undefined}
              className={cn("nav-link", isActive(pathname, link.to) && "text-primary")}
            >
              {t(link.key)}
              {isActive(pathname, link.to) && (
                <motion.span
                  layoutId="nav-underline"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="absolute -bottom-2 left-0 h-px w-full bg-gold"
                />
              )}
            </Link>
          ))}
        </nav>

        <div className="hidden shrink-0 items-center lg:flex">
          <LanguageSwitch />
        </div>

        <div className="flex items-center gap-4 lg:hidden">
          <LanguageSwitch />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={open ? t("nav.close") : t("nav.menu")}
            className="-mr-1 flex h-11 w-11 items-center justify-center text-primary"
          >
            {open ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-[page-enter_.35s_cubic-bezier(.22,.61,.36,1)_both] border-t border-gold/30 bg-[#F8F4EC] lg:hidden">
          <nav aria-label="Mobile" className="mx-auto max-w-[1440px] px-5 py-4 sm:px-8">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={cn(
                  "flex items-center justify-between border-b border-gold/20 py-4 font-display text-xl",
                  isActive(pathname, link.to) ? "text-primary" : "text-foreground/75"
                )}
              >
                {t(link.key)}
                <span aria-hidden="true" className="text-gold">
                  ↗
                </span>
              </Link>
            ))}
            <p className="eyebrow pt-6 pb-2 text-foreground/45">{t("brand.tagline")}</p>
          </nav>
        </div>
      )}
    </header>
  );
}