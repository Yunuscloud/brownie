"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { Header } from "./Header";
import { Footer } from "./Footer";

interface LegalPageLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function LegalPageLayout({
  title,
  subtitle,
  children,
}: LegalPageLayoutProps) {
  const { activeBrand, layout, getBrandTheme } = useStore();
  const theme = getBrandTheme(activeBrand);

  return (
    <div
      className="min-h-screen flex flex-col transition-colors duration-500"
      style={{ backgroundColor: theme.bg, color: theme.text }}
    >
      <Header brand={activeBrand} />

      <main
        className="flex-1 mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-16"
        style={{ maxWidth: `${Math.min(layout.containerMaxWidth, 960)}px` }}
      >
        <Link
          href={`/shop/${activeBrand}`}
          className="inline-flex items-center gap-1.5 text-xs opacity-75 hover:opacity-100 mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Mağazaya Dön</span>
        </Link>

        <div
          className="rounded-3xl p-6 sm:p-10 space-y-6"
          style={{
            backgroundColor: theme.surface,
            border: `1px solid ${theme.border}`,
          }}
        >
          <div
            className="space-y-2 pb-6 border-b"
            style={{ borderColor: theme.border }}
          >
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em]"
              style={{ color: theme.accent }}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Yasal Bilgilendirme</span>
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold">
              {title}
            </h1>
            <p className="text-sm opacity-75">{subtitle}</p>
          </div>

          <div className="space-y-5 text-sm leading-relaxed opacity-90">
            {children}
          </div>
        </div>
      </main>

      <Footer brand={activeBrand} />
    </div>
  );
}
