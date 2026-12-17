"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Truck, MessageCircle, Lock } from "lucide-react";
import { BRANDS } from "@/lib/brands";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";
import { buildSupportWhatsAppUrl } from "@/lib/whatsapp";
import { formatPrice } from "@/lib/utils";

export function Footer({ brand }: { brand: BrandId }) {
  const theme = BRANDS[brand];
  const otherBrand: BrandId = brand === "brownie" ? "brownie-bag" : "brownie";
  const { settings } = useStore();

  return (
    <footer
      className="mt-20 transition-colors duration-500"
      style={{
        backgroundColor: theme.isDark ? "#1B1005" : "#EFE3D2",
        color: theme.text,
        borderTop: `1px solid ${theme.border}`,
      }}
    >
      {/* Trust Pillars */}
      <div
        className="border-b"
        style={{ borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
                color: theme.accent,
              }}
            >
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Sigortalı Hızlı Kargo</p>
              <p className="text-xs opacity-75">
                {formatPrice(settings.freeShippingLimit)} üzeri siparişlerde ücretsiz teslimat
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
                color: theme.accent,
              }}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">256-Bit PayTR Güvencesi</p>
              <p className="text-xs opacity-75">
                Kredi kartı ile taksitli ve güvenli ödeme altyapısı
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: theme.surface,
                border: `1px solid ${theme.border}`,
                color: theme.accent,
              }}
            >
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold">Kişisel Concierge Sipariş</p>
              <p className="text-xs opacity-75">
                WhatsApp üzerinden anında ürün fotoğrafı ve hızlı sipariş
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <div
            className="h-14 w-36 rounded-lg overflow-hidden p-1.5 inline-flex items-center justify-center"
            style={{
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
          <p className="text-sm leading-relaxed max-w-md opacity-80">
            {theme.description}
          </p>
          <a
            href={buildSupportWhatsAppUrl(settings.whatsappNumber, brand)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] underline underline-offset-4"
            style={{ color: theme.accent }}
          >
            WhatsApp Sipariş Hattı
          </a>
        </div>

        <div className="space-y-3">
          <h4 className="font-serif text-lg font-semibold">Koleksiyonlar</h4>
          <ul className="space-y-2 text-sm opacity-80">
            {theme.categories.map((cat) => (
              <li key={cat}>
                <Link
                  href={`/shop/${brand}?category=${encodeURIComponent(cat)}`}
                  className="hover:opacity-100 transition-opacity"
                >
                  {cat}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h4 className="font-serif text-lg font-semibold">Diğer Dünyamız</h4>
          <p className="text-xs opacity-75 leading-relaxed">
            {BRANDS[otherBrand].tagline}
          </p>
          <Link
            href={`/shop/${otherBrand}`}
            className="inline-block px-4 py-2.5 rounded-full text-xs font-semibold tracking-[0.14em] uppercase transition-transform hover:scale-[1.02]"
            style={{
              backgroundColor: BRANDS[otherBrand].bg,
              color: BRANDS[otherBrand].text,
              border: `1px solid ${BRANDS[otherBrand].accent}`,
            }}
          >
            {BRANDS[otherBrand].displayName} Keşfet
          </Link>
        </div>
      </div>

      {/* Bottom Bar */}
      <div
        className="border-t py-5 px-4 sm:px-6 lg:px-8"
        style={{ borderColor: theme.border }}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-70">
          <p>
            © {new Date().getFullYear()} BROWNİE & BROWNIE BAG. Tüm hakları saklıdır.
          </p>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:opacity-100">
              Çift Vitrin
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 hover:opacity-100"
            >
              <Lock className="w-3 h-3" />
              Yönetim Paneli
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
