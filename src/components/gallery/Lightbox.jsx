import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from "lucide-react";
import { Image } from "@/components/ui/image";
import { useLanguage } from "@/lib/LanguageContext";

export function Lightbox({ photos, index, onClose, onNavigate }) {
  const { t, pick } = useLanguage();
  const photo = photos[index];
  const [zoomed, setZoomed] = useState(false);
  const [direction, setDirection] = useState(1);
  const touchStart = useRef(null);

  const step = useCallback(
    (dir) => {
      if (photos.length === 0) return;
      setDirection(dir);
      onNavigate((index + dir + photos.length) % photos.length);
    },
    [index, photos.length, onNavigate]
  );

  useEffect(() => {
    setZoomed(false);
  }, [index]);

  useEffect(() => {
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", handleKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKey);
      document.body.style.overflow = previous;
    };
  }, [onClose, step]);

  if (!photo) return null;
  const caption = pick(photo, "caption");

  const handleTouchStart = (event) => {
    touchStart.current = event.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStart.current === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current;
    touchStart.current = null;
    if (Math.abs(delta) < 55) return;
    step(delta < 0 ? 1 : -1);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={caption || t("gallery.eyebrow")}
      className="fade-in fixed inset-0 z-[80] flex flex-col bg-[#1C0D11]/97"
    >
      <div className="flex items-center justify-between px-5 py-4 sm:px-8">
        <p className="eyebrow text-[#F8F4EC]/55">
          {index + 1} / {photos.length}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoomed((value) => !value)}
            aria-label={zoomed ? "Zoom out" : "Zoom in"}
            className="hidden h-11 w-11 items-center justify-center text-[#F8F4EC]/70 transition-colors hover:text-[#F8F4EC] sm:flex"
          >
            {zoomed ? <ZoomOut className="h-5 w-5" strokeWidth={1.5} /> : <ZoomIn className="h-5 w-5" strokeWidth={1.5} />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-11 w-11 items-center justify-center text-[#F8F4EC]/70 transition-colors hover:text-[#F8F4EC]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden px-3 sm:px-16"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label={t("common.previous")}
          className="absolute left-2 z-10 flex h-12 w-12 items-center justify-center border border-[#F8F4EC]/25 text-[#F8F4EC]/80 transition-colors hover:border-[#B99A65] hover:text-[#F8F4EC] sm:left-6"
        >
          <ChevronLeft className="h-5 w-5" strokeWidth={1.5} />
        </button>

        <div className={zoomed ? "h-full w-full overflow-auto" : "flex h-full w-full items-center justify-center"}>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={photo.id}
              custom={direction}
              initial={{ opacity: 0, x: direction * 40, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: direction * -40, scale: 0.97 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="flex w-full items-center justify-center"
            >
              <Image
                src={photo.image}
                alt={photo.alt_text || caption || "Ganpati celebration photograph"}
                onClick={() => setZoomed((value) => !value)}
                className={`w-full max-w-5xl object-contain transition-transform duration-500 ${
                  zoomed ? "h-auto max-h-none scale-100 cursor-zoom-out" : "h-[64vh] cursor-zoom-in"
                }`}
                fittingType="fit"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => step(1)}
          aria-label={t("common.next")}
          className="absolute right-2 z-10 flex h-12 w-12 items-center justify-center border border-[#F8F4EC]/25 text-[#F8F4EC]/80 transition-colors hover:border-[#B99A65] hover:text-[#F8F4EC] sm:right-6"
        >
          <ChevronRight className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </div>

      <div className="px-5 pb-8 pt-4 text-center sm:px-8">
        {caption && <p className="mx-auto max-w-2xl font-body text-sm leading-relaxed text-[#F1E7DA]/80">{caption}</p>}
      </div>
    </div>
  );
}