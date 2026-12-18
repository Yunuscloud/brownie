"use client";

import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";
import { useStore } from "@/context/StoreContext";

export default function IadeVeDegisimPage() {
  const { settings } = useStore();
  const storeName = settings.storeName || "BROWNİE & BROWNIE BAG";

  return (
    <LegalPageLayout
      title="İade & Değişim Koşulları"
      subtitle={`${storeName} ayrıcalıklı müşteri memnuniyeti ve kolay iade politikası.`}
    >
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">14 Gün İçinde Kolay İade</h2>
        <p>
          Satın aldığınız ürünleri teslimat tarihinden itibaren 14 gün içinde
          kullanılmamış, etiketi çıkarılmamış ve orijinal hediye kutusu bozulmamış
          olmak şartıyla iade veya değişim için gönderebilirsiniz.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">İade Süreci Nasıl İşler?</h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Sipariş numaranızla birlikte WhatsApp destek hattımızdan veya{" "}
            {settings.storeEmail || "iletişim kanallarımızdan"} iade/değişim
            talebinizi iletin.
          </li>
          <li>
            Ürünü orijinal faturası ve koruyucu kutusuyla anlaşmalı kargo
            firmamıza teslim edin.
          </li>
          <li>
            Ürün depomuza ulaşıp incelendikten sonra en geç 3-7 iş günü içinde
            ödeme iadeniz aynı yöntemle gerçekleştirilir.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">
          Kişiye Özel Üretimler
        </h2>
        <p>
          Alıcının talebi üzerine kişiselleştirilen (isim baskılı, özel ölçü vb.)
          ürünlerde üretim hatası olmadığı sürece cayma hakkı kullanılamaz.
        </p>
      </section>
    </LegalPageLayout>
  );
}
