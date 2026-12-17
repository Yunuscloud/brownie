"use client";

import React from "react";
import Link from "next/link";
import { AlertTriangle, MessageCircle } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { buildSupportWhatsAppUrl } from "@/lib/whatsapp";

export default function PaymentFailedPage() {
  const { settings, activeBrand } = useStore();

  return (
    <main className="min-h-screen bg-[#241608] text-[#F8F6F2] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl bg-[#2F1E0E] border border-red-400/35 p-8 sm:p-10 text-center space-y-5 shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-full bg-red-500/15 border border-red-400/60 flex items-center justify-center text-red-400">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-3xl font-semibold">
          Ödeme Tamamlanamadı
        </h1>
        <p className="text-sm text-[#B5A592] leading-relaxed">
          Kart işleminiz sırasında bir sorun oluştu veya işlem iptal edildi.
          Sepetiniz korunmaktadır; dilerseniz tekrar deneyebilir veya WhatsApp
          hattımızdan siparişinizi anında tamamlayabilirsiniz.
        </p>
        <div className="pt-2 space-y-3">
          <a
            href={buildSupportWhatsAppUrl(settings.whatsappNumber, activeBrand)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-5 rounded-full bg-[#25D366] text-[#0B2E17] text-xs font-semibold uppercase tracking-[0.14em] flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 fill-current" />
            <span>WhatsApp ile Yardım Al</span>
          </a>
          <Link
            href="/"
            className="block w-full py-3 px-5 rounded-full border border-[#C5A059]/40 text-[#F8F6F2] text-xs font-semibold uppercase tracking-[0.14em]"
          >
            Ana Sayfaya Dön
          </Link>
        </div>
      </div>
    </main>
  );
}
