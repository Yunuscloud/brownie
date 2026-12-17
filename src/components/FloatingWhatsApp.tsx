"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { motion } from "framer-motion";
import { useStore } from "@/context/StoreContext";
import { BRANDS } from "@/lib/brands";
import { buildSupportWhatsAppUrl } from "@/lib/whatsapp";

export function FloatingWhatsApp() {
  const pathname = usePathname();
  const { activeBrand, settings, layout, getBrandTheme } = useStore();

  // Hide on admin panel or when toggled off in Theme Studio
  if (pathname?.startsWith("/admin") || !layout.showFloatingWhatsApp) {
    return null;
  }

  const theme = getBrandTheme(activeBrand);
  const href = buildSupportWhatsAppUrl(settings.whatsappNumber, activeBrand);

  return (
    <motion.a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="WhatsApp Destek Hattı"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.95 }}
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 pl-3.5 pr-4 py-3 rounded-full shadow-2xl transition-colors duration-500 group"
      style={{
        backgroundColor: theme.isDark ? "#2F1E0E" : "#47190E",
        color: "#F8F6F2",
        border: `1.5px solid ${theme.accent}`,
        boxShadow: theme.isDark
          ? "0 12px 32px rgba(0, 0, 0, 0.55)"
          : "0 12px 32px rgba(71, 25, 14, 0.28)",
      }}
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366] text-white shadow-inner">
        <MessageCircle className="w-4 h-4 fill-current" />
        <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25D366]" />
        </span>
      </span>
      <span className="hidden sm:flex flex-col leading-tight">
        <span className="text-[10px] uppercase tracking-[0.16em] opacity-80">
          Hızlı Sipariş
        </span>
        <span className="text-xs font-semibold">WhatsApp Destek</span>
      </span>
    </motion.a>
  );
}
