"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, PanInfo } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { BRANDS } from "@/lib/brands";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";

export function SplitHero() {
  const router = useRouter();
  const { setActiveBrand, getBrandTheme } = useStore();
  const [hovered, setHovered] = useState<BrandId | null>(null);
  const [enteringBrand, setEnteringBrand] = useState<BrandId | null>(null);
  const [mobilePreview, setMobilePreview] = useState<BrandId | null>(null);

  const brownie = getBrandTheme("brownie");
  const brownieBag = getBrandTheme("brownie-bag");

  const enterBrand = (brand: BrandId) => {
    if (enteringBrand) return;
    setActiveBrand(brand);
    setEnteringBrand(brand);
    setTimeout(() => {
      router.push(`/shop/${brand}`);
    }, 480);
  };

  const handleMobileDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const threshold = 60;
    if (info.offset.x > threshold || info.velocity.x > 350) {
      // Swipe right -> BROWNİE
      enterBrand("brownie");
    } else if (info.offset.x < -threshold || info.velocity.x < -350) {
      // Swipe left -> BROWNIE bag
      enterBrand("brownie-bag");
    } else {
      setMobilePreview(null);
    }
  };

  const handleMobileDrag = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 25) {
      setMobilePreview("brownie");
    } else if (info.offset.x < -25) {
      setMobilePreview("brownie-bag");
    } else {
      setMobilePreview(null);
    }
  };

  const leftWidth =
    enteringBrand === "brownie"
      ? "100%"
      : enteringBrand === "brownie-bag"
      ? "0%"
      : hovered === "brownie"
      ? "60%"
      : hovered === "brownie-bag"
      ? "40%"
      : "50%";

  const rightWidth =
    enteringBrand === "brownie-bag"
      ? "100%"
      : enteringBrand === "brownie"
      ? "0%"
      : hovered === "brownie-bag"
      ? "60%"
      : hovered === "brownie"
      ? "40%"
      : "50%";

  return (
    <main className="relative w-full h-[100dvh] overflow-hidden select-none bg-[#241608]">
      {/* ==================== DESKTOP SPLIT-SCREEN (md+) ==================== */}
      <div className="hidden md:flex w-full h-full relative">
        {/* LEFT HALF: BROWNİE (Dark Espresso) */}
        <motion.section
          animate={{ width: leftWidth }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          onMouseEnter={() => setHovered("brownie")}
          onMouseLeave={() => setHovered(null)}
          onClick={() => enterBrand("brownie")}
          className="relative h-full overflow-hidden cursor-pointer flex flex-col items-center justify-center px-10 text-center group"
          style={{ backgroundColor: brownie.bg, color: brownie.text }}
        >
          {/* Ambient Editorial Background */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20 transition-transform duration-1000 ease-out group-hover:scale-105"
            style={{ backgroundImage: `url(${brownie.heroImage})` }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, rgba(36,22,8,0.55) 0%, rgba(36,22,8,0.92) 80%)",
            }}
          />

          {/* Subtle Gold Corner Hairline */}
          <div className="absolute inset-6 border border-[#C5A059]/20 pointer-events-none transition-opacity duration-500 group-hover:border-[#C5A059]/45" />

          {/* Content */}
          <motion.div
            animate={{
              scale: hovered === "brownie" ? 1.03 : 1,
              opacity: enteringBrand === "brownie-bag" ? 0 : 1,
            }}
            transition={{ duration: 0.5 }}
            className="relative z-10 max-w-md flex flex-col items-center space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] uppercase tracking-[0.25em] border border-[#C5A059]/40 text-[#C5A059] bg-[#2F1E0E]/60 backdrop-blur-sm">
              <Sparkles className="w-3 h-3" />
              Takı & Özel Koleksiyon
            </span>

            <div className="w-64 lg:w-72 h-28 flex items-center justify-center rounded-xl overflow-hidden">
              <img
                src={brownie.logo}
                alt="BROWNİE Logo"
                className="w-full h-full object-contain drop-shadow-2xl"
              />
            </div>

            <p className="font-serif text-xl lg:text-2xl tracking-wide text-[#F8F6F2]/90">
              {brownie.subtitle}
            </p>

            <p className="text-xs lg:text-sm leading-relaxed text-[#B5A592] max-w-sm">
              {brownie.description}
            </p>

            <div className="pt-2">
              <span className="inline-flex items-center gap-3 px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.2em] bg-[#C5A059] text-[#241608] transition-all duration-300 group-hover:bg-[#F8F6F2] group-hover:gap-4 shadow-xl">
                <span>Koleksiyonu Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </motion.div>
        </motion.section>

        {/* Center Luxury Vertical Divider */}
        <AnimatePresence>
          {!enteringBrand && (
            <motion.div
              exit={{ opacity: 0 }}
              className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center"
              style={{
                left:
                  hovered === "brownie"
                    ? "60%"
                    : hovered === "brownie-bag"
                    ? "40%"
                    : "50%",
                transition: "left 0.65s cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <div className="w-12 h-12 rounded-full bg-[#241608] border border-[#C5A059]/60 shadow-2xl flex items-center justify-center text-[#C5A059] font-serif text-sm tracking-widest">
                &amp;
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* RIGHT HALF: BROWNIE bag (Warm Cream) */}
        <motion.section
          animate={{ width: rightWidth }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          onMouseEnter={() => setHovered("brownie-bag")}
          onMouseLeave={() => setHovered(null)}
          onClick={() => enterBrand("brownie-bag")}
          className="relative h-full overflow-hidden cursor-pointer flex flex-col items-center justify-center px-10 text-center group"
          style={{ backgroundColor: brownieBag.bg, color: brownieBag.text }}
        >
          {/* Ambient Editorial Background */}
          <div
            className="absolute inset-0 bg-cover bg-center opacity-15 transition-transform duration-1000 ease-out group-hover:scale-105"
            style={{ backgroundImage: `url(${brownieBag.heroImage})` }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at center, rgba(249,242,231,0.55) 0%, rgba(249,242,231,0.92) 80%)",
            }}
          />

          {/* Subtle Caramel Corner Hairline */}
          <div className="absolute inset-6 border border-[#B48349]/25 pointer-events-none transition-opacity duration-500 group-hover:border-[#B48349]/55" />

          {/* Content */}
          <motion.div
            animate={{
              scale: hovered === "brownie-bag" ? 1.03 : 1,
              opacity: enteringBrand === "brownie" ? 0 : 1,
            }}
            transition={{ duration: 0.5 }}
            className="relative z-10 max-w-md flex flex-col items-center space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] uppercase tracking-[0.25em] border border-[#B48349]/40 text-[#47190E] bg-[#F1E6D6]/80 backdrop-blur-sm">
              <Sparkles className="w-3 h-3 text-[#B48349]" />
              Lüks Çanta &amp; Deri
            </span>

            <div className="w-64 lg:w-72 h-28 flex items-center justify-center rounded-xl overflow-hidden">
              <img
                src={brownieBag.logo}
                alt="BROWNIE bag Logo"
                className="w-full h-full object-contain"
              />
            </div>

            <p className="font-serif text-xl lg:text-2xl tracking-wide text-[#47190E]">
              {brownieBag.subtitle}
            </p>

            <p className="text-xs lg:text-sm leading-relaxed text-[#7D5A47] max-w-sm">
              {brownieBag.description}
            </p>

            <div className="pt-2">
              <span className="inline-flex items-center gap-3 px-7 py-3.5 rounded-full text-xs font-semibold uppercase tracking-[0.2em] bg-[#47190E] text-[#F9F2E7] transition-all duration-300 group-hover:bg-[#B48349] group-hover:gap-4 shadow-xl">
                <span>Çantaları Keşfet</span>
                <ArrowRight className="w-4 h-4" />
              </span>
            </div>
          </motion.div>
        </motion.section>
      </div>

      {/* ==================== MOBILE TOUCH SWIPE + SPLIT EXPERIENCE (< md) ==================== */}
      <div className="md:hidden relative w-full h-full flex flex-col overflow-hidden">
        {/* Top Floating Switcher Pill */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 w-[90%] max-w-sm">
          <div className="flex items-center justify-between p-1 rounded-full bg-[#1B1005]/85 backdrop-blur-md border border-[#C5A059]/35 shadow-2xl">
            <button
              type="button"
              onClick={() => enterBrand("brownie")}
              className="flex-1 py-2 px-3 rounded-full text-[11px] font-semibold tracking-[0.14em] text-[#F8F6F2] bg-[#241608] border border-[#C5A059]/40 transition-transform active:scale-95"
            >
              BROWNİE
            </button>
            <button
              type="button"
              onClick={() => enterBrand("brownie-bag")}
              className="flex-1 py-2 px-3 rounded-full text-[11px] font-semibold tracking-[0.14em] text-[#47190E] bg-[#F9F2E7] border border-[#B48349]/40 ml-1 transition-transform active:scale-95"
            >
              BROWNIE bag
            </button>
          </div>
        </div>

        {/* Draggable Swipe Surface wrapping both halves */}
        <motion.div
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.42}
          onDrag={handleMobileDrag}
          onDragEnd={handleMobileDragEnd}
          className="w-full h-full flex flex-col touch-pan-y cursor-grab active:cursor-grabbing"
        >
          {/* Top Half: BROWNİE */}
          <motion.div
            onClick={() => enterBrand("brownie")}
            animate={{
              height:
                enteringBrand === "brownie"
                  ? "100%"
                  : enteringBrand === "brownie-bag"
                  ? "0%"
                  : mobilePreview === "brownie"
                  ? "62%"
                  : mobilePreview === "brownie-bag"
                  ? "38%"
                  : "50%",
            }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            className="relative w-full overflow-hidden flex flex-col items-center justify-center px-6 pt-14 pb-6 text-center"
            style={{ backgroundColor: brownie.bg, color: brownie.text }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center opacity-20"
              style={{ backgroundImage: `url(${brownie.heroImage})` }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(36,22,8,0.78) 0%, rgba(36,22,8,0.9) 100%)",
              }}
            />

            <div className="relative z-10 flex flex-col items-center space-y-3">
              <div className="w-48 h-16 flex items-center justify-center">
                <img
                  src={brownie.logo}
                  alt="BROWNİE"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="font-serif text-base text-[#F8F6F2]/90">
                Takı, Bilezik, Kolye &amp; Tesbih
              </p>
              <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] bg-[#C5A059] text-[#241608]">
                <span>Mağazaya Gir</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </motion.div>

          {/* Center Swipe Indicator Bar */}
          {!enteringBrand && (
            <div className="relative z-20 -my-4 flex items-center justify-center pointer-events-none">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1B1005] border border-[#C5A059]/60 text-[#F8F6F2] text-[10px] uppercase tracking-[0.16em] shadow-xl">
                <ChevronLeft className="w-3.5 h-3.5 text-[#C5A059] animate-pulse" />
                <span>Sola Çanta • Sağa Takı Kaydır</span>
                <ChevronRight className="w-3.5 h-3.5 text-[#C5A059] animate-pulse" />
              </div>
            </div>
          )}

          {/* Bottom Half: BROWNIE bag */}
          <motion.div
            onClick={() => enterBrand("brownie-bag")}
            animate={{
              height:
                enteringBrand === "brownie-bag"
                  ? "100%"
                  : enteringBrand === "brownie"
                  ? "0%"
                  : mobilePreview === "brownie-bag"
                  ? "62%"
                  : mobilePreview === "brownie"
                  ? "38%"
                  : "50%",
            }}
            transition={{ type: "spring", stiffness: 280, damping: 30 }}
            className="relative w-full overflow-hidden flex flex-col items-center justify-center px-6 pt-6 pb-10 text-center"
            style={{ backgroundColor: brownieBag.bg, color: brownieBag.text }}
          >
            <div
              className="absolute inset-0 bg-cover bg-center opacity-15"
              style={{ backgroundImage: `url(${brownieBag.heroImage})` }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(249,242,231,0.72) 0%, rgba(249,242,231,0.92) 100%)",
              }}
            />

            <div className="relative z-10 flex flex-col items-center space-y-3">
              <div className="w-48 h-16 flex items-center justify-center">
                <img
                  src={brownieBag.logo}
                  alt="BROWNIE bag"
                  className="w-full h-full object-contain"
                />
              </div>
              <p className="font-serif text-base text-[#47190E]">
                Lüks Çanta &amp; Deri Koleksiyonu
              </p>
              <span className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-[11px] font-semibold uppercase tracking-[0.18em] bg-[#47190E] text-[#F9F2E7]">
                <span>Mağazaya Gir</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </main>
  );
}
