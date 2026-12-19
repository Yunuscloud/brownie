"use client";

import React, { useCallback, useRef, useState } from "react";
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

export function SplitHero() {
  const router = useRouter();
  const { setActiveBrand, getBrandTheme, copy } = useStore();
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Percentage of the screen showing the LEFT brand (BROWNIE): 50% = exact half-and-half
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [enteringBrand, setEnteringBrand] = useState<BrandId | null>(null);

  const brownie = getBrandTheme("brownie");
  const brownieBag = getBrandTheme("brownie-bag");

  const enterBrand = useCallback(
    (brand: BrandId, customTarget?: string) => {
      if (enteringBrand) return;
      const target =
        (customTarget || "").trim() ||
        (brand === "brownie" ? brownie.ctaLink : brownieBag.ctaLink) ||
        `/shop/${brand}`;

      if (/^https?:\/\//i.test(target)) {
        window.open(target, "_blank", "noopener,noreferrer");
        return;
      }

      setActiveBrand(brand);
      setEnteringBrand(brand);
      setSplitPercent(brand === "brownie" ? 100 : 0);
      setTimeout(() => {
        router.push(target);
      }, 420);
    },
    [enteringBrand, router, setActiveBrand, brownie.ctaLink, brownieBag.ctaLink]
  );

  const brownieBgImage = brownie.splitImage || brownie.heroImage;
  const brownieImgOpacity = Math.max(0, Math.min(100, brownie.splitImageOpacity ?? 42)) / 100;
  const brownieOverlayPct = Math.max(0, Math.min(95, brownie.splitOverlayOpacity ?? 72));
  const brownieBlur = Math.max(0, Math.min(12, brownie.splitImageBlur ?? 0));

  const bagBgImage = brownieBag.splitImage || brownieBag.heroImage;
  const bagImgOpacity = Math.max(0, Math.min(100, brownieBag.splitImageOpacity ?? 36)) / 100;
  const bagOverlayPct = Math.max(0, Math.min(95, brownieBag.splitOverlayOpacity ?? 74));
  const bagBlur = Math.max(0, Math.min(12, brownieBag.splitImageBlur ?? 0));

  const updateSplitFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const raw = ((clientX - rect.left) / rect.width) * 100;
    const clamped = Math.max(8, Math.min(92, raw));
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

    // If user dragged far right (> 82%), enter BROWNIE; far left (< 18%), enter BROWNIE BAG
    if (splitPercent >= 82) {
      enterBrand("brownie");
    } else if (splitPercent <= 18) {
      enterBrand("brownie-bag");
    }
  };

  // Visual transition smoothing when not actively dragging
  const smoothTransition = isDragging
    ? "none"
    : "clip-path 0.45s cubic-bezier(0.22, 1, 0.36, 1), left 0.45s cubic-bezier(0.22, 1, 0.36, 1)";

  return (
    <main
      ref={containerRef}
      className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#241608]"
    >
      {/* ==================== BASE LAYER (RIGHT SIDE): BROWNIE BAG ==================== */}
      <section
        className="absolute inset-0 w-full h-full flex items-center justify-end overflow-hidden"
        style={{ backgroundColor: brownieBag.bg, color: brownieBag.text }}
      >
        {/* Subtle Editorial Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-300"
          style={{
            backgroundImage: `url(${bagBgImage})`,
            opacity: bagImgOpacity,
            filter: bagBlur > 0 ? `blur(${bagBlur}px)` : undefined,
            transform: bagBlur > 0 ? "scale(1.06)" : undefined,
          }}
        />
        {/* Calm Warm Cream Gradient Overlay */}
        <div
          className="absolute inset-0 transition-all duration-300"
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

        {/* Right Side Content Column */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-4 sm:px-10 md:px-14 text-center">
          <motion.div
            animate={{
              opacity: enteringBrand === "brownie" ? 0 : 1,
              scale: splitPercent < 42 ? 1.02 : 1,
            }}
            transition={{ duration: 0.35 }}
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
                className="px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[13px] font-medium tracking-[0.14em] uppercase active:scale-[0.98] transition-all hover:opacity-90"
                style={{
                  backgroundColor: brownieBag.text,
                  color: brownieBag.bg,
                }}
              >
                {brownieBag.ctaText || "Koleksiyonu Gör"}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== CLIPPED TOP LAYER (LEFT SIDE): BROWNIE ==================== */}
      <section
        className="absolute inset-0 w-full h-full flex items-center justify-start overflow-hidden"
        style={{
          backgroundColor: brownie.bg,
          color: brownie.text,
          clipPath: `inset(0 ${100 - splitPercent}% 0 0)`,
          transition: smoothTransition,
        }}
      >
        {/* Subtle Editorial Background Image */}
        <div
          className="absolute inset-0 bg-cover bg-center transition-all duration-300"
          style={{
            backgroundImage: `url(${brownieBgImage})`,
            opacity: brownieImgOpacity,
            filter: brownieBlur > 0 ? `blur(${brownieBlur}px)` : undefined,
            transform: brownieBlur > 0 ? "scale(1.06)" : undefined,
          }}
        />
        {/* Calm Espresso Gradient Overlay */}
        <div
          className="absolute inset-0 transition-all duration-300"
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

        {/* Left Side Content Column */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-4 sm:px-10 md:px-14 text-center">
          <motion.div
            animate={{
              opacity: enteringBrand === "brownie-bag" ? 0 : 1,
              scale: splitPercent > 58 ? 1.02 : 1,
            }}
            transition={{ duration: 0.35 }}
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
                className="px-6 sm:px-8 py-2.5 sm:py-3.5 text-xs sm:text-[13px] font-medium tracking-[0.14em] uppercase active:scale-[0.98] transition-all hover:opacity-90"
                style={{
                  backgroundColor: brownie.accent,
                  color: brownie.bg,
                }}
              >
                {brownie.ctaText || "Koleksiyonu Gör"}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== TOP QUICK SWITCHER PILL (ALWAYS ACCESSIBLE) ==================== */}
      <div className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 z-30">
        <div
          className="flex items-center p-1 rounded-full backdrop-blur-md shadow-2xl"
          style={{
            backgroundColor: `${brownie.bg}D9`,
            border: `1px solid ${brownie.accent}59`,
          }}
        >
          <button
            type="button"
            onClick={() => enterBrand("brownie")}
            className="px-3.5 sm:px-5 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold tracking-[0.14em] transition-colors whitespace-nowrap"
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
            className="px-3.5 sm:px-5 py-1.5 rounded-full text-[10px] sm:text-xs font-semibold tracking-[0.14em] ml-1 transition-colors whitespace-nowrap"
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
            if (e.key === "ArrowLeft") setSplitPercent((p) => Math.max(10, p - 5));
            if (e.key === "ArrowRight") setSplitPercent((p) => Math.min(90, p + 5));
          }}
          style={{
            left: `${splitPercent}%`,
            transition: smoothTransition,
            touchAction: "none",
          }}
          className="absolute top-0 bottom-0 -ml-6 w-12 z-40 flex items-center justify-center cursor-ew-resize group"
        >
          {/* Clean Hairline Divider (no heavy glow) */}
          <div className="w-[1px] h-full bg-[#C5A059]/70" />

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

      {/* Subtle Bottom Drag Hint */}
      {!enteringBrand && (
        <div className="pointer-events-none absolute bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-30">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1A1006]/75 backdrop-blur-md border border-[#C5A059]/30 text-[#F8F6F2]/90 text-[10px] sm:text-[11px] tracking-[0.14em] uppercase whitespace-nowrap shadow-lg">
            {copy.splitDragHint || "← Sağa / Sola Kaydırın →"}
          </span>
        </div>
      )}
    </main>
  );
}
