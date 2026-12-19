"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Truck, MessageCircle, Lock, Mail, Instagram } from "lucide-react";
import { BrandId } from "@/types";
import { useStore } from "@/context/StoreContext";
import { buildSupportWhatsAppUrl } from "@/lib/whatsapp";
import { formatPrice } from "@/lib/utils";

export function Footer({ brand }: { brand: BrandId }) {
  const { settings, layout, footer, getBrandTheme } = useStore();
  const theme = getBrandTheme(brand);
  const otherBrand: BrandId = brand === "brownie" ? "brownie-bag" : "brownie";
  const otherTheme = getBrandTheme(otherBrand);

  return (
    <footer
      data-studio-section="footer"
      className="mt-20 transition-colors duration-500"
      style={{
        backgroundColor: theme.surface,
        color: theme.text,
        borderTop: `1px solid ${theme.border}`,
      }}
    >
      {/* Trust Pillars */}
      {footer.showTrustBar && (
        <div className="border-b" style={{ borderColor: theme.border }}>
          <div
            className="mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6"
            style={{ maxWidth: `${layout.containerMaxWidth}px` }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.bg,
                  border: `1px solid ${theme.border}`,
                  color: theme.accent,
                }}
              >
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {footer.trust1Title || "Sigortalı Hızlı Kargo"}
                </p>
                <p className="text-xs opacity-75">
                  {formatPrice(settings.freeShippingLimit)}{" "}
                  {footer.trust1Desc || "üzeri siparişlerde ücretsiz teslimat"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.bg,
                  border: `1px solid ${theme.border}`,
                  color: theme.accent,
                }}
              >
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {footer.trust2Title || "Güvenli Alışveriş"}
                </p>
                <p className="text-xs opacity-75">
                  {footer.trust2Desc ||
                    "SSL korumalı ödeme ve güvenli sipariş altyapısı"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3.5">
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: theme.bg,
                  border: `1px solid ${theme.border}`,
                  color: theme.accent,
                }}
              >
                <MessageCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {footer.trust3Title || "Kişisel Concierge Sipariş"}
                </p>
                <p className="text-xs opacity-75">
                  {footer.trust3Desc ||
                    "WhatsApp üzerinden anında ürün fotoğrafı ve hızlı sipariş"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Footer Grid */}
      <div
        className="mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-10"
        style={{ maxWidth: `${layout.containerMaxWidth}px` }}
      >
        <div className="md:col-span-5 space-y-4">
          <div className="h-11 w-40 inline-flex items-center justify-start">
            <img
              src={theme.logo}
              alt={theme.displayName}
              className="h-full w-full object-contain object-left"
            />
          </div>
          <p className="text-sm leading-relaxed max-w-md opacity-80">
            {footer.aboutText?.trim() ? footer.aboutText : theme.description}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1">
            <a
              href={buildSupportWhatsAppUrl(settings.whatsappNumber, brand)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] underline underline-offset-4"
              style={{ color: theme.accent }}
            >
              {footer.whatsappLinkLabel || "WhatsApp Sipariş Hattı"}
            </a>
            {settings.storeEmail && (
              <a
                href={`mailto:${settings.storeEmail}`}
                className="inline-flex items-center gap-1.5 text-xs opacity-80 hover:opacity-100 transition-opacity"
              >
                <Mail className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                <span>{settings.storeEmail}</span>
              </a>
            )}
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs opacity-80 hover:opacity-100 transition-opacity"
              >
                <Instagram className="w-3.5 h-3.5" style={{ color: theme.accent }} />
                <span>{footer.instagramLinkLabel || "Instagram"}</span>
              </a>
            )}
          </div>
        </div>

        <div className="md:col-span-2 space-y-3">
          <h4 className="font-serif text-lg font-semibold">
            {footer.collectionsHeading || "Koleksiyonlar"}
          </h4>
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

        <div className="md:col-span-2 space-y-3">
          <h4 className="font-serif text-lg font-semibold">
            {footer.infoHeading || "Bilgi & Güven"}
          </h4>
          <ul className="space-y-2 text-sm opacity-80">
            <li>
              <Link href="/mesafeli-satis" className="hover:opacity-100 transition-opacity">
                {footer.legalDistanceSalesLabel || "Mesafeli Satış Sözleşmesi"}
              </Link>
            </li>
            <li>
              <Link href="/iade-ve-degisim" className="hover:opacity-100 transition-opacity">
                {footer.legalReturnsLabel || "İade & Değişim Koşulları"}
              </Link>
            </li>
            <li>
              <Link href="/kvkk" className="hover:opacity-100 transition-opacity">
                {footer.legalKvkkLabel || "KVKK & Gizlilik Politikası"}
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-3">
          <h4 className="font-serif text-lg font-semibold">
            {footer.otherBrandHeading || "Diğer Dünyamız"}
          </h4>
          <p className="text-xs opacity-75 leading-relaxed">
            {otherTheme.tagline}
          </p>
          <Link
            href={`/shop/${otherBrand}`}
            className="inline-block px-4 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase transition-transform hover:scale-[1.02]"
            style={{
              borderRadius: `${layout.buttonBorderRadius}px`,
              backgroundColor: otherTheme.bg,
              color: otherTheme.text,
              border: `1px solid ${otherTheme.accent}`,
            }}
          >
            {otherTheme.displayName} {footer.otherBrandButtonSuffix || "Keşfet"}
          </Link>
        </div>
      </div>

      {/* Bottom Bar */}
      <div
        className="border-t pt-5 pb-20 sm:pb-20 px-4 sm:px-6 lg:px-8"
        style={{ borderColor: theme.border }}
      >
        <div
          className="mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs opacity-70"
          style={{ maxWidth: `${layout.containerMaxWidth}px` }}
        >
          <p>
            © {new Date().getFullYear()}{" "}
            {settings.storeName || `${theme.displayName} & ${otherTheme.displayName}`}.{" "}
            {footer.copyrightText || "Tüm hakları saklıdır."}
          </p>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:opacity-100">
              {footer.splitViewLinkLabel || "Çift Vitrin"}
            </Link>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 hover:opacity-100"
            >
              <Lock className="w-3 h-3" />
              {footer.adminLinkLabel || "Yönetim Paneli"}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
