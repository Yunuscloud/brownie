"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ShoppingBag, Sparkles, LayoutGrid } from "lucide-react";
import { BRANDS } from "@/lib/brands";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";

interface HeaderProps {
  brand: BrandId;
  onBrandSwitch?: (nextBrand: BrandId) => void;
}

export function Header({ brand, onBrandSwitch }: HeaderProps) {
  const router = useRouter();
  const { settings, cartCount, setIsCartOpen, setActiveBrand, layout, getBrandTheme } =
    useStore();
  const theme = getBrandTheme(brand);

  const handleSwitch = (target: BrandId) => {
    if (target === brand) return;
    setActiveBrand(target);
    if (onBrandSwitch) {
      onBrandSwitch(target);
    } else {
      router.push(`/shop/${target}`);
    }
  };

  return (
    <header
      className="sticky top-0 z-40 transition-colors duration-500 backdrop-blur-md"
      style={{
        backgroundColor: theme.isDark
          ? "rgba(36, 22, 8, 0.92)"
          : "rgba(249, 242, 231, 0.92)",
        borderBottom: `1px solid ${theme.border}`,
        color: theme.text,
      }}
    >
      {/* Top Announcement Bar */}
      {layout.showAnnouncementBar && settings.announcementText && (
        <div
          className="px-4 py-1.5 text-center text-[11px] sm:text-xs tracking-[0.14em] uppercase font-medium transition-colors duration-500"
          style={{
            backgroundColor: theme.isDark ? "#1B1005" : "#47190E",
            color: theme.isDark ? "#C5A059" : "#F9F2E7",
          }}
        >
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="w-3 h-3 shrink-0" />
            <span>{settings.announcementText}</span>
          </span>
        </div>
      )}

      {/* Main Navigation Row */}
      <div
        className="mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3"
        style={{
          maxWidth: `${layout.containerMaxWidth}px`,
          height: `${layout.headerHeight}px`,
        }}
      >
        {/* Left: Split-Screen Home Button + Brand Logo */}
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/"
            title="Çift Vitrin Ana Sayfa"
            className="p-2 rounded-full transition-opacity hover:opacity-75 shrink-0"
            style={{
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
            }}
          >
            <LayoutGrid className="w-4 h-4" style={{ color: theme.accent }} />
          </Link>

          <Link
            href={`/shop/${brand}`}
            className="flex items-center gap-2.5 group shrink-0"
          >
            <div
              className="h-10 sm:h-12 rounded-lg overflow-hidden flex items-center justify-center p-1 transition-transform duration-300 group-hover:scale-[1.02]"
              style={{
                width: `${layout.logoWidth}px`,
                backgroundColor: theme.bg,
                border: `1px solid ${theme.border}`,
              }}
            >
              <img
                src={theme.logo}
                alt={theme.displayName}
                className="h-full w-full object-contain"
              />
            </div>
          </Link>
        </div>

        {/* Center: Instant Brand Switcher Pill */}
        <div
          className="flex items-center p-1 rounded-full shrink-0"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
          }}
          role="tablist"
          aria-label="Marka Geçişi"
        >
          {(["brownie", "brownie-bag"] as BrandId[]).map((id) => {
            const isActive = brand === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleSwitch(id)}
                className="relative px-3 sm:px-5 py-1.5 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold tracking-[0.12em] transition-colors duration-300"
                style={{
                  color: isActive
                    ? id === "brownie"
                      ? "#F8F6F2"
                      : "#47190E"
                    : theme.muted,
                }}
              >
                {isActive && (
                  <motion.span
                    layoutId="headerBrandSwitcherPill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full shadow-sm"
                    style={{
                      backgroundColor: id === "brownie" ? "#241608" : "#F9F2E7",
                      border: `1px solid ${
                        id === "brownie" ? "#C5A059" : "#B48349"
                      }`,
                    }}
                  />
                )}
                <span className="relative z-10 whitespace-nowrap">
                  {id === "brownie" ? "BROWNİE" : "BROWNIE BAG"}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Cart Button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label="Sepeti Aç"
            className="relative inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 rounded-full text-xs font-medium tracking-wider uppercase transition-all hover:scale-[1.03]"
            style={{
              backgroundColor: theme.surface,
              border: `1px solid ${theme.border}`,
              color: theme.text,
            }}
          >
            <ShoppingBag className="w-4 h-4" style={{ color: theme.accent }} />
            <span className="hidden sm:inline">Sepet</span>
            {cartCount > 0 && (
              <span
                className="min-w-5 h-5 px-1.5 rounded-full text-[10px] font-bold flex items-center justify-center"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.isDark ? "#241608" : "#F9F2E7",
                }}
              >
                {cartCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
