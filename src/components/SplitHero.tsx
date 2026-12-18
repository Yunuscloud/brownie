"use client";

import React, { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, GripVertical, Sparkles, ChevronLeft, ChevronRight } from "lucide-react";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";

export function SplitHero() {
  const router = useRouter();
  const { setActiveBrand, getBrandTheme } = useStore();
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Percentage of the screen showing the LEFT brand (BROWNİE): 50% = exact half-and-half
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [enteringBrand, setEnteringBrand] = useState<BrandId | null>(null);

  const brownie = getBrandTheme("brownie");
  const brownieBag = getBrandTheme("brownie-bag");

  const enterBrand = useCallback(
    (brand: BrandId) => {
      if (enteringBrand) return;
      setActiveBrand(brand);
      setEnteringBrand(brand);
      setSplitPercent(brand === "brownie" ? 100 : 0);
      setTimeout(() => {
        router.push(`/shop/${brand}`);
      }, 420);
    },
    [enteringBrand, router, setActiveBrand]
  );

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

    // If user dragged far right (> 82%), enter BROWNİE; far left (< 18%), enter BROWNIE BAG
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
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${brownieBag.heroImage})` }}
        />
        {/* Dynamic Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(135deg, ${brownieBag.bg}E0 0%, ${brownieBag.surface}EB 60%, ${brownieBag.bg}F2 100%)`,
          }}
        />
        {/* Decorative Corner Frame */}
        <div
          className="absolute inset-4 sm:inset-6 pointer-events-none"
          style={{ border: `1px solid ${brownieBag.border}` }}
        />

        {/* Right Side Content Column (anchored in right half on both desktop & mobile!) */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-3 sm:px-8 md:px-12 text-center">
          <motion.div
            animate={{
              opacity: enteringBrand === "brownie" ? 0 : 1,
              scale: splitPercent < 42 ? 1.03 : 1,
            }}
            transition={{ duration: 0.35 }}
            className="max-w-md flex flex-col items-center space-y-3 sm:space-y-5"
          >
            <span
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 rounded-full text-[9px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.24em] backdrop-blur-sm"
              style={{
                border: `1px solid ${brownieBag.accent}66`,
                color: brownieBag.text,
                backgroundColor: `${brownieBag.surface}D9`,
              }}
            >
              <Sparkles
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0"
                style={{ color: brownieBag.accent }}
              />
              <span className="truncate">{brownieBag.tagline}</span>
            </span>

            <div className="w-32 sm:w-56 lg:w-68 h-14 sm:h-24 flex items-center justify-center rounded-xl overflow-hidden">
              <img
                src={brownieBag.logo}
                alt={`${brownieBag.displayName} Logo`}
                className="w-full h-full object-contain"
              />
            </div>

            <p
              className="font-serif text-sm sm:text-xl lg:text-2xl tracking-wide leading-snug"
              style={{ color: brownieBag.text }}
            >
              {brownieBag.subtitle}
            </p>

            <p
              className="hidden sm:block text-xs lg:text-sm leading-relaxed max-w-sm"
              style={{ color: brownieBag.muted }}
            >
              {brownieBag.description}
            </p>

            <div className="pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => enterBrand("brownie-bag")}
                className="inline-flex items-center gap-1.5 sm:gap-3 px-3.5 sm:px-7 py-2 sm:py-3.5 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] active:scale-95 transition-all shadow-lg hover:brightness-110"
                style={{
                  backgroundColor: brownieBag.text,
                  color: brownieBag.bg,
                }}
              >
                <span>Keşfet</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ==================== CLIPPED TOP LAYER (LEFT SIDE): BROWNİE ==================== */}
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
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{ backgroundImage: `url(${brownie.heroImage})` }}
        />
        {/* Dynamic Gradient Overlay */}
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 30% 50%, ${brownie.surface}B0 0%, ${brownie.bg}F0 85%)`,
          }}
        />
        {/* Subtle Gold Corner Frame */}
        <div
          className="absolute inset-4 sm:inset-6 pointer-events-none"
          style={{ border: `1px solid ${brownie.border}` }}
        />

        {/* Left Side Content Column (anchored in left half on both desktop & mobile!) */}
        <div className="relative z-10 w-1/2 h-full flex flex-col items-center justify-center px-3 sm:px-8 md:px-12 text-center">
          <motion.div
            animate={{
              opacity: enteringBrand === "brownie-bag" ? 0 : 1,
              scale: splitPercent > 58 ? 1.03 : 1,
            }}
            transition={{ duration: 0.35 }}
            className="max-w-md flex flex-col items-center space-y-3 sm:space-y-5"
          >
            <span
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1 rounded-full text-[9px] sm:text-[11px] uppercase tracking-[0.18em] sm:tracking-[0.24em] backdrop-blur-sm"
              style={{
                border: `1px solid ${brownie.accent}73`,
                color: brownie.accent,
                backgroundColor: `${brownie.surface}B3`,
              }}
            >
              <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
              <span className="truncate">{brownie.tagline}</span>
            </span>

            <div className="w-32 sm:w-56 lg:w-68 h-14 sm:h-24 flex items-center justify-center rounded-xl overflow-hidden">
              <img
                src={brownie.logo}
                alt={`${brownie.displayName} Logo`}
                className="w-full h-full object-contain drop-shadow-2xl"
              />
            </div>

            <p
              className="font-serif text-sm sm:text-xl lg:text-2xl tracking-wide leading-snug"
              style={{ color: brownie.text }}
            >
              {brownie.subtitle}
            </p>

            <p
              className="hidden sm:block text-xs lg:text-sm leading-relaxed max-w-sm"
              style={{ color: brownie.muted }}
            >
              {brownie.description}
            </p>

            <div className="pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => enterBrand("brownie")}
                className="inline-flex items-center gap-1.5 sm:gap-3 px-3.5 sm:px-7 py-2 sm:py-3.5 rounded-full text-[10px] sm:text-xs font-semibold uppercase tracking-[0.14em] sm:tracking-[0.2em] active:scale-95 transition-all shadow-xl hover:brightness-110"
                style={{
                  backgroundColor: brownie.accent,
                  color: brownie.bg,
                }}
              >
                <span>Keşfet</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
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
          {/* Crisp Vertical Divider Line */}
          <div className="w-[2px] h-full bg-gradient-to-b from-[#C5A059]/20 via-[#C5A059] to-[#C5A059]/20 shadow-[0_0_16px_rgba(197,160,89,0.65)]" />

          {/* Circular Photoshop-Style Drag Knob */}
          <div
            className={`absolute top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#1C1107]/95 border-2 border-[#C5A059] text-[#F8F6F2] shadow-[0_10px_30px_rgba(0,0,0,0.55)] flex items-center justify-center transition-transform duration-200 ${
              isDragging ? "scale-115 ring-4 ring-[#C5A059]/30" : "group-hover:scale-110"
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
            ← Sağa / Sola Kaydırın →
          </span>
        </div>
      )}
    </main>
  );
}
