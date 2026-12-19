"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { GripVertical, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";

function hexWithOpacity(hex: string, opacityPercent: number): string {
  const cleaned = hex.trim().replace("#", "");
  const alpha = Math.max(0, Math.min(1, opacityPercent / 100));
  if (!/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `rgba(36, 22, 8, ${alpha.toFixed(2)})`;
  }
  const r = parseInt(cleaned.slice(0, 2), 16);
  const g = parseInt(cleaned.slice(2, 4), 16);
  const b = parseInt(cleaned.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

function normalizeUrl(raw?: string, fallback = "/shop/brownie"): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") || /^https?:\/\//i.test(trimmed) || trimmed.startsWith("mailto:") || trimmed.startsWith("tel:")) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

export function SplitHero() {
  const router = useRouter();
  const { setActiveBrand, getBrandTheme, copy, layout } = useStore();
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Percentage of the screen showing the LEFT brand (BROWNIE): 50% = exact half-and-half
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [enteringBrand, setEnteringBrand] = useState<BrandId | null>(null);

  const brownie = getBrandTheme("brownie");
  const brownieBag = getBrandTheme("brownie-bag");

  const brownieTarget = normalizeUrl(brownie.ctaLink, "/shop/brownie");
  const bagTarget = normalizeUrl(brownieBag.ctaLink, "/shop/brownie-bag");

  // Prefetch both brand storefronts immediately so page loads in background while user watches transition
  useEffect(() => {
    router.prefetch("/shop/brownie");
    router.prefetch("/shop/brownie-bag");
    if (brownieTarget.startsWith("/")) router.prefetch(brownieTarget);
    if (bagTarget.startsWith("/")) router.prefetch(bagTarget);
  }, [router, brownieTarget, bagTarget]);

  const enterBrand = useCallback(
    (brand: BrandId, customTarget?: string) => {
      if (enteringBrand) return;
      const target = normalizeUrl(
        customTarget,
        brand === "brownie" ? brownieTarget : bagTarget
      );

      if (/^https?:\/\//i.test(target)) {
        window.open(target, "_blank", "noopener,noreferrer");
        return;
      }

      // Prefetch right away and let user enjoy the smooth center-glide reveal (~880ms)
      router.prefetch(target);
      setActiveBrand(brand);
      setEnteringBrand(brand);
      setSplitPercent(brand === "brownie" ? 100 : 0);

      window.setTimeout(() => {
        router.push(target);
      }, 880);
    },
    [enteringBrand, router, setActiveBrand, brownieTarget, bagTarget]
  );

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(0, Math.min(100, raw));
    setSplitPercent(clamped);
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (enteringBrand) return;
    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || enteringBrand) return;
    updateSplitFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);

    // Dragged far right (>= 80%): smoothly finish expanding BROWNIE & glide its content to center, then enter
    // Dragged far left (<= 20%): smoothly finish expanding BROWNIE BAG & glide its content to center, then enter
    // Between 20% and 80%: stay peacefully where released without redirecting!
    if (splitPercent >= 80) {
      enterBrand("brownie");
    } else if (splitPercent <= 20) {
      enterBrand("brownie-bag");
    }
  };

  const brownieBgImage = brownie.splitImage || brownie.heroImage;
  const brownieImgOpacity =
    Math.max(0, Math.min(100, brownie.splitImageOpacity ?? 42)) / 100;
  const brownieOverlayPct = Math.max(
    0,
    Math.min(95, brownie.splitOverlayOpacity ?? 72)
  );
  const brownieBlur = Math.max(0, Math.min(12, brownie.splitImageBlur ?? 0));

  const bagBgImage = brownieBag.splitImage || brownieBag.heroImage;
  const bagImgOpacity =
    Math.max(0, Math.min(100, brownieBag.splitImageOpacity ?? 36)) / 100;
  const bagOverlayPct = Math.max(
    0,
    Math.min(95, brownieBag.splitOverlayOpacity ?? 74)
  );
  const bagBlur = Math.max(0, Math.min(12, brownieBag.splitImageBlur ?? 0));

  // Smooth horizontal center-glide offsets as each side expands past 50%
  // Left brand (BROWNIE) glides RIGHT toward dead-center (+25vw at 100%)
  const brownieGlideVw =
    splitPercent > 50 ? ((splitPercent - 50) / 50) * 25 : 0;
  // Right brand (BROWNIE BAG) glides LEFT toward dead-center (-25vw at 0%)
  const bagGlideVw =
    splitPercent < 50 ? -((50 - splitPercent) / 50) * 25 : 0;

  // Visual transition smoothing when not actively dragging
  const smoothTransition = isDragging
    ? "none"
    : "clip-path 0.72s cubic-bezier(0.22, 1, 0.36, 1), left 0.72s cubic-bezier(0.22, 1, 0.36, 1)";

  const btnAnimClass = `btn-anim-${layout.buttonHoverAnimation || "shine"}`;

  return (
    <main
      ref={containerRef}
      className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#241608]"
    >
      {/* ==================== RIGHT LAYER (CLIPPED FROM LEFT): BROWNIE BAG ==================== */}
      <section
        className="absolute inset-0 z-10 w-full h-full flex items-center justify-end overflow-hidden"
        style={{
          backgroundColor: brownieBag.bg,
          color: brownieBag.text,
          clipPath: `inset(0 0 0 ${splitPercent}%)`,
          transition: smoothTransition,
        }}
      >
        {/* Subtle Editorial Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `url(${bagBgImage})`,
            opacity: bagImgOpacity,
            filter: bagBlur > 0 ? `blur(${bagBlur}px)` : undefined,
            transform:
              enteringBrand === "brownie-bag"
                ? "scale(1.06)"
                : bagBlur > 0
                ? "scale(1.06)"
                : "scale(1)",
          }}
        />
        {/* Calm Warm Cream Gradient Overlay */}
        <div
          className="absolute inset-0 transition-all duration-500"
          style={{
            background: `linear-gradient(135deg, ${hexWithOpacity(
              brownieBag.bg,
              Math.max(0, bagOverlayPct - 8)
            )} 0%, ${hexWithOpacity(
              brownieBag.surface,
              bagOverlayPct
            )} 55%, ${hexWithOpacity(
              brownieBag.bg,
              Math.min(96, bagOverlayPct + 8)
            )} 100%)`,
          }}
        />

        {/* Right Side Content Column — Glides smoothly to dead center as BROWNIE BAG expands */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-4 sm:px-10 md:px-14 text-center">
          <motion.div
            animate={{
              x: `${bagGlideVw}vw`,
              opacity: enteringBrand === "brownie" ? 0 : 1,
              scale:
                enteringBrand === "brownie-bag"
                  ? 1.05
                  : splitPercent < 42
                  ? 1.02
                  : 1,
            }}
            transition={
              isDragging
                ? { type: "tween", duration: 0.08 }
                : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            }
            className="max-w-sm flex flex-col items-center space-y-4 sm:space-y-6"
          >
            <div className="w-32 sm:w-56 lg:w-64 h-14 sm:h-24 flex items-center justify-center">
              <img
                src={brownieBag.logo}
                alt={`${brownieBag.displayName} Logo`}
                className="w-full h-full object-contain"
              />
            </div>

            <p
              className="font-serif text-base sm:text-2xl lg:text-[26px] tracking-tight leading-snug"
              style={{ color: brownieBag.text }}
            >
              {brownieBag.subtitle}
            </p>

            <p
              className="hidden sm:block text-sm leading-relaxed max-w-xs opacity-80"
              style={{ color: brownieBag.muted }}
            >
              {brownieBag.description}
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => enterBrand("brownie-bag", brownieBag.ctaLink)}
                className={`px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[13px] font-medium tracking-[0.14em] uppercase active:scale-[0.98] ${btnAnimClass}`}
                style={{
                  backgroundColor: brownieBag.text,
                  color: brownieBag.bg,
                  borderRadius: `${Math.min(layout.buttonBorderRadius, 999)}px`,
                }}
              >
                {brownieBag.ctaText || "Koleksiyonu Gör"}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== LEFT LAYER (CLIPPED FROM RIGHT): BROWNIE ==================== */}
      <section
        className="absolute inset-0 z-10 w-full h-full flex items-center justify-start overflow-hidden"
        style={{
          backgroundColor: brownie.bg,
          color: brownie.text,
          clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
          transition: smoothTransition,
        }}
      >
        {/* Subtle Editorial Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-500"
          style={{
            backgroundImage: `url(${brownieBgImage})`,
            opacity: brownieImgOpacity,
            filter: brownieBlur > 0 ? `blur(${brownieBlur}px)` : undefined,
            transform:
              enteringBrand === "brownie"
                ? "scale(1.06)"
                : brownieBlur > 0
                ? "scale(1.06)"
                : "scale(1)",
          }}
        />
        {/* Calm Espresso Gradient Overlay */}
        <div
          className="absolute inset-0 transition-all duration-500"
          style={{
            background: `linear-gradient(135deg, ${hexWithOpacity(
              brownie.bg,
              Math.min(96, brownieOverlayPct + 6)
            )} 0%, ${hexWithOpacity(
              brownie.surface,
              Math.max(0, brownieOverlayPct - 6)
            )} 55%, ${hexWithOpacity(
              brownie.bg,
              Math.min(96, brownieOverlayPct + 8)
            )} 100%)`,
          }}
        />

        {/* Left Side Content Column — Glides smoothly to dead center as BROWNIE expands */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-4 sm:px-10 md:px-14 text-center">
          <motion.div
            animate={{
              x: `${brownieGlideVw}vw`,
              opacity: enteringBrand === "brownie-bag" ? 0 : 1,
              scale:
                enteringBrand === "brownie"
                  ? 1.05
                  : splitPercent > 58
                  ? 1.02
                  : 1,
            }}
            transition={
              isDragging
                ? { type: "tween", duration: 0.08 }
                : { duration: 0.72, ease: [0.22, 1, 0.36, 1] }
            }
            className="max-w-sm flex flex-col items-center space-y-4 sm:space-y-6"
          >
            <div className="w-32 sm:w-56 lg:w-64 h-14 sm:h-24 flex items-center justify-center">
              <img
                src={brownie.logo}
                alt={`${brownie.displayName} Logo`}
                className="w-full h-full object-contain"
              />
            </div>

            <p
              className="font-serif text-base sm:text-2xl lg:text-[26px] tracking-tight leading-snug"
              style={{ color: brownie.text }}
            >
              {brownie.subtitle}
            </p>

            <p
              className="hidden sm:block text-sm leading-relaxed max-w-xs opacity-80"
              style={{ color: brownie.muted }}
            >
              {brownie.description}
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => enterBrand("brownie", brownie.ctaLink)}
                className={`px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[13px] font-medium tracking-[0.14em] uppercase active:scale-[0.98] ${btnAnimClass}`}
                style={{
                  backgroundColor: brownie.accent,
                  color: brownie.bg,
                  borderRadius: `${Math.min(layout.buttonBorderRadius, 999)}px`,
                }}
              >
                {brownie.ctaText || "Koleksiyonu Gör"}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== TOP QUICK SWITCHER PILL (DEAD-CENTER SEAM ON 50% DIVIDER) ==================== */}
      {!enteringBrand && (
        <div className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 z-30">
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-full backdrop-blur-md shadow-2xl min-w-[230px] sm:min-w-[296px]"
            style={{
              backgroundColor: `${brownie.bg}D9`,
              border: `1px solid ${brownie.accent}59`,
            }}
          >
            <button
              type="button"
              onClick={() => enterBrand("brownie")}
              className="px-3 sm:px-5 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold tracking-[0.14em] transition-colors whitespace-nowrap text-center"
              style={{
                color: brownie.text,
                backgroundColor: brownie.bg,
                border: `1px solid ${brownie.accent}73`,
              }}
            >
              {brownie.displayName}
            </button>
            <button
              type="button"
              onClick={() => enterBrand("brownie-bag")}
              className="px-3 sm:px-5 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold tracking-[0.14em] transition-colors whitespace-nowrap text-center"
              style={{
                color: brownieBag.text,
                backgroundColor: brownieBag.bg,
                border: `1px solid ${brownieBag.accent}66`,
              }}
            >
              {brownieBag.displayName}
            </button>
          </div>
        </div>
      )}

      {/* ==================== INTERACTIVE BEFORE/AFTER COMPARISON SLIDER HANDLE ==================== */}
      {!enteringBrand && (
        <div
          role="slider"
          aria-label="Markalar arası karşılaştırma kaydırıcısı"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(splitPercent)}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft")
              setSplitPercent((p) => Math.max(10, p - 5));
            if (e.key === "ArrowRight")
              setSplitPercent((p) => Math.min(90, p + 5));
          }}
          style={{
            left: `${splitPercent}%`,
            transition: smoothTransition,
            touchAction: "none",
          }}
          className="absolute top-0 bottom-0 -ml-6 w-12 z-40 flex items-center justify-center cursor-ew-resize group"
        >
          {/* Clean Hairline Divider */}
          <div className="w-[1px] h-full bg-[#C5A059]/75" />

          {/* Tactile Minimalist Drag Handle */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#1C1107]/90 border border-[#C5A059]/80 text-[#F8F6F2] shadow-lg flex items-center justify-center transition-transform duration-200 ${
              isDragging ? "scale-110" : "group-hover:scale-105"
            }`}
          >
            <ChevronLeft className="w-3.5 h-3.5 text-[#C5A059] -mr-0.5" />
            <GripVertical className="w-3.5 h-3.5 text-[#F8F6F2]/80" />
            <ChevronRight className="w-3.5 h-3.5 text-[#C5A059] -ml-0.5" />
          </div>
        </div>
      )}

      {/* Subtle Bottom Drag Hint or Premium Entering Progress Hairline */}
      {!enteringBrand ? (
        <div className="pointer-events-none absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1A1006]/75 backdrop-blur-md border border-[#C5A059]/30 text-[#F8F6F2]/90 text-[10px] sm:text-[11px] tracking-[0.14em] uppercase whitespace-nowrap shadow-lg">
            {copy.splitDragHint || "← Sağa / Sola Kaydırın →"}
          </span>
        </div>
      ) : (
        <div className="pointer-events-none absolute bottom-0 inset-x-0 z-50 h-1 bg-black/20 overflow-hidden">
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{
              transformOrigin: "left center",
              backgroundColor:
                enteringBrand === "brownie" ? brownie.accent : brownieBag.accent,
            }}
            className="h-full w-full"
          />
        </div>
      )}
    </main>
  );
}
