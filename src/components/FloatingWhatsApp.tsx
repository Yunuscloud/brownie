"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useStore } from "@/context/StoreContext";
import { buildSupportWhatsAppUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const { activeBrand, settings, layout, copy, getBrandTheme, isCartOpen } =
    useStore();

  // Hide on admin panel, checkout page, while cart drawer is open, or when toggled off
  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/odeme") ||
    isCartOpen ||
    !layout.showFloatingWhatsApp
  ) {
    return null;
  }

  const theme = getBrandTheme(activeBrand);
  const href = buildSupportWhatsAppUrl(settings.whatsappNumber, activeBrand);
  const pos = layout.whatsappPosition || "bottom-right";
  const btnStyle = layout.whatsappStyle || "pill";

  const positionClass =
    pos === "bottom-left"
      ? "bottom-5 left-5"
      : pos === "top-right"
      ? "top-24 right-5"
      : pos === "top-left"
      ? "top-24 left-5"
      : "bottom-5 right-5";

  const isIconOnly = btnStyle === "icon";
  const isMinimal = btnStyle === "minimal";

  return (
    <motion.a
      data-studio-section="whatsapp"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Destek Hattı"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      className={`fixed ${positionClass} z-50 flex items-center gap-2.5 ${
        isIconOnly ? "p-2.5" : "pl-3 pr-4 py-2.5"
      } rounded-full shadow-2xl transition-all duration-300 group`}
      style={{
        backgroundColor: isMinimal
          ? `${theme.bg}E6`
          : theme.isDark
          ? theme.surface
          : theme.text,
        color: isMinimal ? theme.text : "#F8F6F2",
        border: `1.5px solid ${theme.accent}`,
        backdropFilter: "blur(12px)",
        boxShadow: theme.isDark
          ? "0 12px 32px rgba(0, 0, 0, 0.55)"
          : "0 12px 32px rgba(71, 25, 14, 0.25)",
      }}
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366] text-white shadow-inner shrink-0">
        <MessageCircle className="w-4 h-4 fill-current" />
        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25D366]" />
        </span>
      </span>
      {!isIconOnly && (
        <span className="hidden sm:flex flex-col leading-tight">
          <span className="text-[10px] uppercase tracking-[0.16em] opacity-80">
            {copy.whatsappTopLabel || "Hızlı Sipariş"}
          </span>
          <span className="text-xs font-semibold">
            {copy.whatsappMainLabel || "WhatsApp Destek"}
          </span>
        </span>
      )}
    </motion.a>
  );
}
