# BROWNİE & BROWNIE bag — Çift Konseptli Lüks E-Ticaret Platformu

**BROWNİE** (Takı, Bilezik, Kolye, Tesbih & Özel Koleksiyon) ve **BROWNIE bag** (Lüks Çanta & Deri Koleksiyonu) için Next.js App Router, Tailwind CSS, Framer Motion, Firebase Firestore, Cloudinary ve PayTR + WhatsApp sipariş altyapısıyla inşa edilmiş çift temalı lüks e-ticaret uygulaması.

## Öne Çıkan Özellikler
- **Split-Screen & Mobil Swipe Vitrin (`/`):** Masaüstünde hover ile `%60 / %40` genişleyen çift marka vitrini; mobilde sağa/sola dokunmatik kaydırma (swipe gesture) ve üst geçiş anahtarıyla anında mağazaya giriş.
- **Canlı Marka Geçişi (Brand Switcher):** Header üzerinden tek tıkla Koyu Espresso (`#241608`) ↔ Sıcak Krem (`#F9F2E7`) temaları arasında geçiş.
- **Çift Sipariş Aksiyonu:** Ürün detay sayfasında otomatik formatlı **WhatsApp Hızlı Sipariş** + **Sepete Ekle / PayTR Kredi Kartı iFrame Ödeme**. PayTR anahtarları girilmemişse kullanıcı zarif bir bildirimle tek tıkla WhatsApp üzerinden siparişini tamamlayabilir.
- **Tam Yetkili Admin Paneli (`/admin`):** Firebase Authentication ile korunan; özet dashboard, Cloudinary sürükle-bırak çoklu fotoğraf yüklemeli ürün yönetimi, sipariş takibi ve canlı mağaza ayarları.

---

## Kurulum Adımları

### 1. Paketleri Yükleyin
Bilgisayarınızda [Node.js LTS](https://nodejs.org/) (v20+) kurulu olmalıdır.

```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın (`.env.local`)
`.env.example` dosyasını `.env.local` adıyla kopyalayın ve aşağıdaki servis anahtarlarınızı girin:

```bash
cp .env.example .env.local
```

#### A) Firebase (Firestore & Authentication)
1. [Firebase Console](https://console.firebase.google.com/) üzerinden ücretsiz (Spark) bir proje oluşturun.
2. **Build > Firestore Database** bölümünden veritabanını başlatın. Uygulama otomatik olarak `products`, `orders` ve `settings` koleksiyonlarını kullanır.
3. **Build > Authentication > Sign-in method** altında **Email/Password** seçeneğini aktif edin ve **Users** sekmesinden yönetici e-posta/şifrenizi oluşturun.
4. **Project Settings > General > Your apps** bölümünden bir Web App oluşturup `NEXT_PUBLIC_FIREBASE_*` değerlerini `.env.local` dosyasına yapıştırın.
5. Admin paneline (`/admin`) giriş yaptıktan sonra üstteki **"Demo Ürünleri Yükle"** butonuna tıklayarak 8 başlangıç ürününü tek tıkla Firestore'a aktarabilirsiniz.

#### B) Cloudinary (Ücretsiz Görsel Yükleme & Otomatik WebP)
1. [Cloudinary](https://cloudinary.com/) üzerinden ücretsiz hesap açın (kredi kartı gerekmez).
2. Dashboard'daki **Cloud Name** bilgisini `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` alanına yazın.
3. **Settings > Upload > Upload presets > Add upload preset** yolundan **Signing Mode: Unsigned** seçerek bir preset oluşturun ve adını `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` alanına yazın.

#### C) PayTR Sanal POS
1. [PayTR Mağaza Paneli](https://www.paytr.com/) > **Bilgi > API Entegrasyon Bilgileri** ekranından `Mağaza No`, `Mağaza Parolası` ve `Mağaza Gizli Anahtarı` bilgilerini alın.
2. `.env.local` dosyasına `PAYTR_MERCHANT_ID`, `PAYTR_MERCHANT_KEY` ve `PAYTR_MERCHANT_SALT` olarak girin.
3. PayTR panelindeki **Bildirim URL (Callback URL)** alanına canlı domain adresinizle şu adresi tanımlayın:
   `https://SIZIN-DOMAININIZ.com/api/paytr/callback`

### 3. Geliştirme ve Production Build

```bash
# Yerel geliştirme sunucusu
npm run dev

# Production build testi
npm run build
npm run start
```

> **Not:** Firebase, Cloudinary veya PayTR anahtarlarını henüz girmeden de projeyi doğrudan `npm run dev` ile çalıştırabilirsiniz. Uygulama yerleşik 8 lüks demo ürünü (4 BROWNİE + 4 BROWNIE bag) ve yerel demo moduyla ilk açılışta eksiksiz görünür.
