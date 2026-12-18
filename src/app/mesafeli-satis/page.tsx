"use client";

import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";
import { useStore } from "@/context/StoreContext";

export default function MesafeliSatisPage() {
  const { settings } = useStore();
  const storeName = settings.storeName || "BROWNIE & BROWNIE BAG";

  return (
    <LegalPageLayout
      title="Mesafeli Satış Sözleşmesi"
      subtitle="6502 sayılı Tüketicinin Korunması Hakkında Kanun ve Mesafeli Sözleşmeler Yönetmeliği uyarınca düzenlenmiştir."
    >
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">1. Taraflar</h2>
        <p>
          İşbu sözleşme, <strong>{storeName}</strong> (Satıcı) ile internet
          sitesi üzerinden sipariş oluşturan Alıcı arasında elektronik ortamda
          akdedilmiştir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">2. Sözleşmenin Konusu</h2>
        <p>
          Alıcı&apos;nın Satıcı&apos;ya ait internet sitesinden elektronik ortamda
          siparişini verdiği ürün/ürünlerin satışı ve teslimi ile ilgili olarak
          tarafların hak ve yükümlülüklerinin belirlenmesidir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">3. Teslimat ve Kargo</h2>
        <p>
          Siparişler, ödemenin onaylanmasının ardından en geç 1-3 iş günü içinde
          sigortalı kargo firmasına teslim edilir.{" "}
          {settings.freeShippingLimit.toLocaleString("tr-TR")} TL ve üzeri
          siparişlerde kargo ücretsizdir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">4. Cayma Hakkı</h2>
        <p>
          Alıcı, ürünü teslim aldığı tarihten itibaren 14 (on dört) gün içinde
          herhangi bir gerekçe göstermeksizin ve cezai şart ödemeksizin
          sözleşmeden cayma hakkına sahiptir. İade edilecek ürünlerin kullanılmamış,
          ambalajı ve aksesuarları eksiksiz olması gerekmektedir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">5. İletişim</h2>
        <p>
          Her türlü soru ve talebiniz için{" "}
          {settings.storeEmail ? (
            <strong>{settings.storeEmail}</strong>
          ) : (
            "WhatsApp destek hattımız"
          )}{" "}
          üzerinden bizimle iletişime geçebilirsiniz.
        </p>
      </section>
    </LegalPageLayout>
  );
}
