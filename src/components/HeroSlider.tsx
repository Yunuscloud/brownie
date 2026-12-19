"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { BrandId, HeroSlide } from "@/types";
import { useStore } from "@/context/StoreContext";

interface HeroSliderProps {
  brand: BrandId;
  onSelectCategory?: (cat: string) => void;
}

function normalizeLinkUrl(raw?: string): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("/") ||
    /^https?:\/\//i.test(trimmed) ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("tel:")
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function HeroSlider({ brand, onSelectCategory }: HeroSliderProps) {
  const router = useRouter();
  const { getBrandTheme, layout } = useStore();
  const theme = getBrandTheme(brand);

  const slides: HeroSlide[] = (theme.slides || []).filter((s) => s.active);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const pointerStartXRef = useRef<number | null>(null);
  const didDragRef = useRef<boolean>(false);

  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const activeSlide = slides[safeIndex];
  const transitionStyle = theme.slideTransition || "fade";
  const autoplaySec = theme.slideAutoplaySeconds ?? 5;
  const slideHeight = theme.slideHeight ?? 420;
  const swipeEnabled = theme.slideSwipeEnabled ?? true;
  const btnAnimClass = `btn-anim-${layout.buttonHoverAnimation || "shine"}`;

  const goTo = useCallback(
    (nextIdx: number, dir: number) => {
      if (slides.length <= 1) return;
      setDirection(dir);
      setIndex((nextIdx + slides.length) % slides.length);
    },
    [slides.length]
  );

  const handleNext = useCallback(() => {
    goTo(safeIndex + 1, 1);
  }, [goTo, safeIndex]);

  const handlePrev = useCallback(() => {
    goTo(safeIndex - 1, -1);
  }, [goTo, safeIndex]);

  useEffect(() => {
    if (paused || autoplaySec <= 0 || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setIndex((prev) => (prev + 1) % slides.length);
    }, autoplaySec * 1000);
    return () => window.clearInterval(timer);
  }, [paused, autoplaySec, slides.length]);

  if (!theme.showSlides || slides.length === 0 || !activeSlide) {
    return null;
  }

  const navigateSlide = (url?: string) => {
    const target = normalizeLinkUrl(url);
    if (!target) return;

    // External URL (including WhatsApp & any pasted website link)
    if (
      /^https?:\/\//i.test(target) ||
      target.startsWith("mailto:") ||
      target.startsWith("tel:")
    ) {
      window.open(target, "_blank", "noopener,noreferrer");
      return;
    }

    // Same-brand category shortcut: filter immediately AND smoothly scroll down to the filtered products!
    try {
      const parsed = new URL(target, window.location.origin);
      const cat = parsed.searchParams.get("category");
      if (
        cat &&
        parsed.pathname === `/shop/${brand}` &&
        onSelectCategory &&
        theme.categories.includes(cat)
      ) {
        onSelectCategory(cat);
        const filterEl = document.querySelector<HTMLElement>(
          '[data-studio-section="categories"]'
        );
        if (filterEl) {
          filterEl.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        return;
      }
    } catch {
      // fallback to router.push
    }

    router.push(target);
  };

  const imgOpacity =
    Math.max(0, Math.min(100, activeSlide.imageOpacity ?? 85)) / 100;
  const overlayAlpha =
    Math.max(0, Math.min(95, activeSlide.overlayOpacity ?? 55)) / 100;
  const align = activeSlide.textAlign || "left";

  const alignClasses =
    align === "center"
      ? "items-center text-center mx-auto"
      : align === "right"
      ? "items-end text-right ml-auto"
      : "items-start text-left";

  const slideVariants = {
    enter: (dir: number) => {
      if (transitionStyle === "slide") {
        return { x: dir >= 0 ? "100%" : "-100%", opacity: 1, zIndex: 2 };
      }
      if (transitionStyle === "zoom") {
        return { opacity: 0, scale: 1.09, zIndex: 2 };
      }
      if (transitionStyle === "blur") {
        return { opacity: 0, filter: "blur(10px)", scale: 1.03, zIndex: 2 };
      }
      return { opacity: 0, zIndex: 2 };
    },
    center: {
      x: "0%",
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      zIndex: 2,
    },
    exit: (dir: number) => {
      if (transitionStyle === "slide") {
        return { x: dir >= 0 ? "-28%" : "28%", opacity: 0.35, zIndex: 1 };
      }
      if (transitionStyle === "zoom") {
        return { opacity: 0, scale: 0.96, zIndex: 1 };
      }
      if (transitionStyle === "blur") {
        return { opacity: 0, filter: "blur(6px)", zIndex: 1 };
      }
      return { opacity: 0, zIndex: 1 };
    },
  };

  return (
    <section
      data-studio-section="slides"
      className="mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2"
      style={{ maxWidth: `${layout.containerMaxWidth}px` }}
    >
      <div
        className={`relative w-full overflow-hidden select-none group ${
          swipeEnabled && slides.length > 1
            ? isDragging
              ? "cursor-grabbing"
              : "cursor-grab"
            : ""
        }`}
        style={{
          height: `clamp(260px, 46vw, ${slideHeight}px)`,
          borderRadius: `${layout.cardBorderRadius}px`,
          backgroundColor: theme.surface,
          border: `1px solid ${theme.border}`,
          touchAction: swipeEnabled ? "pan-y" : "auto",
        }}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => {
          setPaused(false);
          if (isDragging) {
            pointerStartXRef.current = null;
            setIsDragging(false);
            setDragOffsetX(0);
          }
        }}
        onPointerDown={(e) => {
          if (!swipeEnabled || slides.length <= 1) return;
          // Ignore clicks directly on buttons so arrows/dots/CTA work cleanly
          if ((e.target as HTMLElement).closest("button")) return;
          pointerStartXRef.current = e.clientX;
          didDragRef.current = false;
          setIsDragging(true);
          setDragOffsetX(0);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!isDragging || pointerStartXRef.current === null) return;
          const delta = e.clientX - pointerStartXRef.current;
          if (Math.abs(delta) > 8) {
            didDragRef.current = true;
          }
          // Damped live drag feedback so user feels the slide respond under their finger/mouse
          setDragOffsetX(Math.max(-90, Math.min(90, delta * 0.35)));
        }}
        onPointerUp={(e) => {
          if (!isDragging || pointerStartXRef.current === null) return;
          const delta = e.clientX - pointerStartXRef.current;
          pointerStartXRef.current = null;
          setIsDragging(false);
          setDragOffsetX(0);
          if (Math.abs(delta) >= 42) {
            if (delta < 0) handleNext();
            else handlePrev();
          }
        }}
        onPointerCancel={() => {
          pointerStartXRef.current = null;
          setIsDragging(false);
          setDragOffsetX(0);
        }}
      >
        {/* Seamless Simultaneous Crossfade / Push-Slide (NO dark flash!) */}
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={activeSlide.id}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              duration: transitionStyle === "zoom" ? 0.8 : 0.68,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              x: isDragging ? dragOffsetX : 0,
            }}
            onClick={() => {
              if (didDragRef.current) {
                didDragRef.current = false;
                return;
              }
              navigateSlide(activeSlide.linkUrl);
            }}
            className="absolute inset-0 cursor-pointer"
          >
            {/* Background Photo with configurable opacity */}
            <img
              src={activeSlide.image}
              alt={activeSlide.title}
              draggable={false}
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-[4500ms] ease-out ${
                transitionStyle === "zoom"
                  ? "scale-105 group-hover:scale-110"
                  : "group-hover:scale-[1.03]"
              }`}
              style={{ opacity: imgOpacity }}
            />

            {/* Configurable Gradient Overlay for crisp text readability */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  align === "center"
                    ? `linear-gradient(180deg, rgba(16,10,4,${(
                        overlayAlpha * 0.45
                      ).toFixed(2)}) 0%, rgba(16,10,4,${overlayAlpha.toFixed(
                        2
                      )}) 100%)`
                    : align === "right"
                    ? `linear-gradient(270deg, rgba(16,10,4,${Math.min(
                        0.95,
                        overlayAlpha + 0.15
                      ).toFixed(2)}) 0%, rgba(16,10,4,${(
                        overlayAlpha * 0.55
                      ).toFixed(2)}) 58%, rgba(16,10,4,0.12) 100%)`
                    : `linear-gradient(90deg, rgba(16,10,4,${Math.min(
                        0.95,
                        overlayAlpha + 0.15
                      ).toFixed(2)}) 0%, rgba(16,10,4,${(
                        overlayAlpha * 0.55
                      ).toFixed(2)}) 58%, rgba(16,10,4,0.12) 100%)`,
              }}
            />

            {/* Slide Content with subtle staggered entrance */}
            <div className="relative z-10 h-full w-full flex flex-col justify-end sm:justify-center px-14 sm:px-20 lg:px-24 py-10 sm:py-12">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.55,
                  delay: 0.12,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`max-w-xl flex flex-col gap-3 ${alignClasses}`}
              >
                {activeSlide.subtitle && (
                  <span
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em]"
                    style={{ color: theme.accent }}
                  >
                    {activeSlide.subtitle}
                  </span>
                )}

                <h2 className="font-serif text-2xl sm:text-4xl lg:text-[42px] font-medium text-[#F8F6F2] leading-[1.12] tracking-tight">
                  {activeSlide.title}
                </h2>

                {activeSlide.buttonText && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigateSlide(activeSlide.linkUrl);
                      }}
                      className={`inline-flex items-center gap-2 px-5 sm:px-6 py-2.5 sm:py-3 text-[11px] sm:text-xs font-semibold uppercase tracking-[0.15em] ${btnAnimClass}`}
                      style={{
                        borderRadius: `${Math.min(
                          layout.buttonBorderRadius,
                          999
                        )}px`,
                        backgroundColor: theme.accent,
                        color: "#241608",
                      }}
                    >
                      <span>{activeSlide.buttonText}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </motion.div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Minimal Navigation Arrows */}
        {slides.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Önceki slayt"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1A1006]/70 hover:bg-[#1A1006]/95 border border-[#C5A059]/40 text-[#F8F6F2] flex items-center justify-center backdrop-blur-sm transition-all opacity-80 hover:opacity-100"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Sonraki slayt"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#1A1006]/70 hover:bg-[#1A1006]/95 border border-[#C5A059]/40 text-[#F8F6F2] flex items-center justify-center backdrop-blur-sm transition-all opacity-80 hover:opacity-100"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Progress Dots */}
            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1A1006]/55 backdrop-blur-sm">
              {slides.map((s, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Slayt ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      goTo(idx, idx > safeIndex ? 1 : -1);
                    }}
                    className="h-1.5 rounded-full transition-all duration-300"
                    style={{
                      width: isActive ? "24px" : "7px",
                      backgroundColor: isActive
                        ? theme.accent
                        : "rgba(248, 246, 242, 0.45)",
                    }}
                  />
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
