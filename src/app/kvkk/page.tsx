"use client";

import React from "react";
import { LegalPageLayout } from "@/components/LegalPageLayout";
import { useStore } from "@/context/StoreContext";

export default function KvkkPage() {
  const { settings } = useStore();
  const storeName = settings.storeName || "BROWNIE & BROWNIE BAG";

  return (
    <LegalPageLayout
      title="KVKK & Gizlilik Politikası"
      subtitle="6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında aydınlatma metni."
    >
      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">1. Veri Sorumlusu</h2>
        <p>
          <strong>{storeName}</strong> olarak kişisel verilerinizin güvenliğine
          en üst düzeyde önem veriyoruz. Sipariş ve iletişim süreçlerinde
          paylaştığınız ad, soyad, adres, telefon ve e-posta bilgileriniz yalnızca
          siparişinizin hazırlanması, faturalandırılması ve teslimatı amacıyla
          işlenmektedir.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">
          2. Verilerin Korunması ve Paylaşımı
        </h2>
        <p>
          Kişisel verileriniz üçüncü şahıslarla ticari amaçla paylaşılmaz;
          yalnızca teslimat için anlaşmalı kargo firmaları ve yasal zorunluluk
          halinde yetkili kamu kurumları ile sınırlı olarak paylaşılır.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-serif text-xl font-semibold">3. Haklarınız</h2>
        <p>
          KVKK&apos;nın 11. maddesi uyarınca verilerinizin işlenip işlenmediğini
          öğrenme, düzeltme veya silinmesini talep etme haklarına sahipsiniz.
          Başvurularınızı{" "}
          <strong>{settings.storeEmail || "iletişim adresimiz"}</strong>{" "}
          üzerinden iletebilirsiniz.
        </p>
      </section>
    </LegalPageLayout>
  );
}
