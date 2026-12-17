"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { CheckCircle2, Sparkles } from "lucide-react";
import { useStore } from "@/context/StoreContext";

export default function PaymentSuccessPage() {
  const { clearCart } = useStore();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return (
    <main className="min-h-screen bg-[#241608] text-[#F8F6F2] flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl bg-[#2F1E0E] border border-[#C5A059]/35 p-8 sm:p-10 text-center space-y-5 shadow-2xl">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#C5A059]/15 border border-[#C5A059] flex items-center justify-center text-[#C5A059]">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-[#C5A059]">
          <Sparkles className="w-3.5 h-3.5" />
          Siparişiniz Alındı
        </span>
        <h1 className="font-serif text-3xl font-semibold">
          Ödemeniz Başarıyla Onaylandı
        </h1>
        <p className="text-sm text-[#B5A592] leading-relaxed">
          BROWNİE &amp; BROWNIE bag koleksiyonumuzu tercih ettiğiniz için teşekkür
          ederiz. Siparişiniz özel hediye kutusunda hazırlanarak sigortalı kargo
          ile adresinize gönderilecektir.
        </p>
        <div className="pt-3 flex flex-col sm:flex-row gap-3">
          <Link
            href="/shop/brownie"
            className="flex-1 py-3 px-4 rounded-full bg-[#C5A059] text-[#241608] text-xs font-semibold uppercase tracking-[0.14em]"
          >
            BROWNİE
          </Link>
          <Link
            href="/shop/brownie-bag"
            className="flex-1 py-3 px-4 rounded-full bg-[#F9F2E7] text-[#47190E] text-xs font-semibold uppercase tracking-[0.14em]"
          >
            BROWNIE bag
          </Link>
        </div>
      </div>
    </main>
  );
}
