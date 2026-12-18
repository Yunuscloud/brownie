import {
  AdminUser,
  DiscountCoupon,
  Product,
  SiteLayoutSettings,
  SiteThemeSettings,
  StoreSettings,
} from "@/types";
import { BRANDS } from "./brands";

export const DEFAULT_LAYOUT_SETTINGS: SiteLayoutSettings = {
  gridColumnsDesktop: 4,
  gridColumnsMobile: 2,
  cardBorderRadius: 16,
  cardGap: 24,
  cardPadding: 0,
  cardAspectRatio: "4/5",
  cardTitleSize: 18,
  cardPriceSize: 15,
  heroPaddingY: 64,
  heroTitleSize: 44,
  headerHeight: 72,
  logoWidth: 112,
  buttonBorderRadius: 999,
  containerMaxWidth: 1280,
  showAnnouncementBar: true,
  showSearchBar: true,
  showQuickAddButton: true,
  showStockBadges: true,
  showFloatingWhatsApp: true,
  cardHoverAnimation: "zoom",
  buttonHoverAnimation: "shine",
  cardStyle: "clean",
  heroStyle: "editorial",
  headerStyle: "glass",
  whatsappPosition: "bottom-right",
  whatsappStyle: "pill",
};

export const DEFAULT_THEME_SETTINGS: SiteThemeSettings = {
  layout: DEFAULT_LAYOUT_SETTINGS,
  deviceOverrides: {
    desktop: {},
    tablet: {},
    mobile: {},
  },
  brands: {
    brownie: {
      displayName: BRANDS.brownie.displayName,
      tagline: BRANDS.brownie.tagline,
      subtitle: BRANDS.brownie.subtitle,
      description: BRANDS.brownie.description,
      heroImage: BRANDS.brownie.heroImage,
      logo: BRANDS.brownie.logo,
      bg: BRANDS.brownie.bg,
      surface: BRANDS.brownie.surface,
      text: BRANDS.brownie.text,
      accent: BRANDS.brownie.accent,
      muted: BRANDS.brownie.muted,
      categories: [...BRANDS.brownie.categories],
      showShowcase: true,
      showcaseTitle: "Öne Çıkan Koleksiyonlar",
      showcaseTiles: [
        {
          id: "tile-b-1",
          title: "Altın Bilezikler",
          subtitle: "El işçiliği imza tasarımlar",
          image:
            "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
          category: "Bilezik",
        },
        {
          id: "tile-b-2",
          title: "Özel Kesim Tesbih",
          subtitle: "Ateş kehribarı koleksiyonu",
          image:
            "https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=900&q=85",
          category: "Tesbih",
        },
        {
          id: "tile-b-3",
          title: "Kolyeler",
          subtitle: "Zamansız şampanya ışıltısı",
          image:
            "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85",
          category: "Kolye",
        },
      ],
    },
    "brownie-bag": {
      displayName: BRANDS["brownie-bag"].displayName,
      tagline: BRANDS["brownie-bag"].tagline,
      subtitle: BRANDS["brownie-bag"].subtitle,
      description: BRANDS["brownie-bag"].description,
      heroImage: BRANDS["brownie-bag"].heroImage,
      logo: BRANDS["brownie-bag"].logo,
      bg: BRANDS["brownie-bag"].bg,
      surface: BRANDS["brownie-bag"].surface,
      text: BRANDS["brownie-bag"].text,
      accent: BRANDS["brownie-bag"].accent,
      muted: BRANDS["brownie-bag"].muted,
      categories: [...BRANDS["brownie-bag"].categories],
      showShowcase: true,
      showcaseTitle: "Seçkin Deri Vitrini",
      showcaseTiles: [
        {
          id: "tile-bag-1",
          title: "Omuz Çantaları",
          subtitle: "İtalyan hakiki deri",
          image:
            "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85",
          category: "Omuz Çantası",
        },
        {
          id: "tile-bag-2",
          title: "El Çantaları",
          subtitle: "Gündüzden geceye zarafet",
          image:
            "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
          category: "El Çantası",
        },
        {
          id: "tile-bag-3",
          title: "Crossbody & Cüzdan",
          subtitle: "Minimalist şehir stili",
          image:
            "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&q=85",
          category: "Crossbody",
        },
      ],
    },
  },
};

export const DEFAULT_ADMIN_USERS: AdminUser[] = [
  {
    id: "admin-root",
    username: "admin",
    password: "brownie2026",
    fullName: "Yunus Altay",
    email: "yunusaltay444@gmail.com",
    role: "super_admin",
    active: true,
    createdAt: "2026-12-01T09:00:00.000Z",
  },
];

export const DEFAULT_COUPONS: DiscountCoupon[] = [
  {
    id: "coupon-welcome",
    code: "BROWNIE10",
    type: "percentage",
    value: 10,
    minCartAmount: 1500,
    brand: "all",
    active: true,
    createdAt: "2026-12-01T09:00:00.000Z",
  },
];

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "BROWNİE & BROWNIE BAG",
  whatsappNumber: "905551234567",
  announcementText:
    "2.500 ₺ ve Üzeri Tüm Siparişlerde Ücretsiz Sigortalı Kargo • Özel Hediye Paketiyle Gönderim",
  freeShippingLimit: 2500,
  shippingFee: 120,
  paytrEnabled: true,
  ibanInfo: {
    enabled: true,
    bankName: "Garanti BBVA",
    accountHolder: "BROWNİE LUXURY",
    iban: "TR00 0006 2000 0000 0000 0000 00",
    note: "Havale/EFT açıklama kısmına ad soyadınızı veya sipariş numaranızı yazmayı unutmayınız.",
  },
  storeEmail: "iletisim@brownieluxury.com",
  instagramUrl: "https://instagram.com",
  theme: DEFAULT_THEME_SETTINGS,
};

export const SEED_PRODUCTS: Product[] = [
  // ==================== BROWNİE (4 Lüks Aksesuar / Tesbih / Bilezik / Kolye) ====================
  {
    id: "brownie-sovereign-kehribar-tesbih",
    brand: "brownie",
    category: "Tesbih",
    title: "Sovereign Ateş Kehribarı 33'lü Özel Kesim Tesbih",
    slug: "sovereign-ates-kehribari-tesbih",
    description:
      "Usta tornacıların elinden çıkan, derin konyak-espresso tonlu kapsül kesim ateş kehribarı tesbih. 925 ayar altın mikron kaplama imame ve özel tasarım püskülüyle koleksiyonluk bir parça. Kadife BROWNİE kutusunda sertifikasıyla sunulur.",
    price: 3850,
    discountPrice: 3290,
    images: [
      "https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 9,
    featured: true,
    active: true,
    material: "Birinci Sınıf Ateş Kehribarı & 925 Ayar Altın Kaplama Gümüş Püskül",
    dimensions: "Tane Ölçüsü: 7.5 x 11 mm • Toplam Uzunluk: 34 cm",
    variants: [
      {
        name: "Püskül Rengi",
        options: ["Şampanya Altın", "Antik Bronz"],
      },
    ],
    createdAt: "2026-11-10T10:00:00.000Z",
  },
  {
    id: "brownie-aurelia-kelepce-bilezik",
    brand: "brownie",
    category: "Bilezik",
    title: "Aurelia 18K Altın Kaplama Sculptural Kelepçe Bilezik",
    slug: "aurelia-18k-altin-kaplama-kelepce-bilezik",
    description:
      "Mimari çizgilerden ilham alan, pürüzsüz ayna cilalı 18K şampanya altın mikron kaplama kelepçe bilezik. Tek başına güçlü bir imza ya da saatle kusursuz bir eşlikçi olarak tasarlandı. Kararmaya karşı koruyucu lak kaplamalıdır.",
    price: 2650,
    discountPrice: null,
    images: [
      "https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 14,
    featured: true,
    active: true,
    material: "316L Çelik Üzeri 18K Şampanya Altın Mikron Kaplama",
    dimensions: "İç Çap: 58 mm (S/M) & 63 mm (M/L) • Genişlik: 8 mm",
    variants: [
      {
        name: "Ölçü",
        options: ["S / M (16-17 cm)", "M / L (18-19 cm)"],
      },
      {
        name: "Bitiş",
        options: ["Parlak Altın", "Fırçalanmış Mat Altın"],
      },
    ],
    createdAt: "2026-11-12T10:00:00.000Z",
  },
  {
    id: "brownie-noir-oniks-madalyon-kolye",
    brand: "brownie",
    category: "Kolye",
    title: "Noir Oniks & Şampanya Altın Madalyon Kolye",
    slug: "noir-oniks-sampanya-altin-madalyon-kolye",
    description:
      "Doğal kesim siyah oniks taşını çevreleyen ince el işçiliği altın çerçeve ve burgu zincir. Minimalist lüksün geceden gündüze taşınan en seçkin ifadesi.",
    price: 2950,
    discountPrice: 2490,
    images: [
      "https://images.unsplash.com/photo-1599643477877-530eb83abc8e?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 7,
    featured: true,
    active: true,
    material: "Doğal Siyah Oniks Taşı & 925 Ayar 18K Altın Kaplama Gümüş",
    dimensions: "Zincir: 45 cm + 5 cm Uzatma • Madalyon Çapı: 18 mm",
    variants: [
      {
        name: "Zincir Uzunluğu",
        options: ["45 cm", "50 cm"],
      },
    ],
    createdAt: "2026-11-15T10:00:00.000Z",
  },
  {
    id: "brownie-atelier-signet-yuzuk",
    brand: "brownie",
    category: "Yüzük & Özel Seri",
    title: "Atelier Signet El İşçiliği Mührü Yüzük",
    slug: "atelier-signet-el-isciligi-muhru-yuzuk",
    description:
      "Klasik mühür yüzük formunun modern BROWNİE estetiğiyle yeniden yorumu. Yumuşak oval üst yüzeyi, ağırlıklı dengeli gövdesi ve sıcak altın yansımasıyla her kombine sofistike bir imza atar.",
    price: 2150,
    discountPrice: null,
    images: [
      "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1603561591411-07134e71a2a9?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 11,
    featured: false,
    active: true,
    material: "925 Ayar Gümüş Üzeri 2.5 Mikron 18K Altın Kaplama",
    dimensions: "Üst Yüzey: 11 x 13 mm • Ağırlık: 6.4 gr",
    variants: [
      {
        name: "Yüzük Ölçüsü",
        options: ["12", "14", "16", "18"],
      },
    ],
    createdAt: "2026-11-18T10:00:00.000Z",
  },

  // ==================== BROWNIE bag (4 Lüks Çanta & Deri Koleksiyonu) ====================
  {
    id: "brownie-bag-sienna-deri-el-cantasi",
    brand: "brownie-bag",
    category: "El Çantası",
    title: "Sienna Yapısal Hakiki Deri El Çantası",
    slug: "sienna-yapisal-hakiki-deri-el-cantasi",
    description:
      "Seçkin dana derisinden el işçiliğiyle üretilen Sienna, keskin mimari hatları ve altın bronz kilit detayıyla BROWNIE bag koleksiyonunun amiral gemisidir. Çıkarılabilir omuz askısı sayesinde hem elde hem omuzda kusursuz duruş sağlar.",
    price: 7450,
    discountPrice: 6690,
    images: [
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 6,
    featured: true,
    active: true,
    material: "%100 İtalyan Dokulu Dana Derisi • Süet İç Astar • Fırçalanmış Bronz Aksesuar",
    dimensions: "Genişlik: 28 cm • Yükseklik: 21 cm • Derinlik: 11 cm",
    variants: [
      {
        name: "Renk",
        options: ["Karamel Konyak", "Koyu Çikolata", "Sıcak Fildişi"],
      },
    ],
    createdAt: "2026-11-11T10:00:00.000Z",
  },
  {
    id: "brownie-bag-cognac-zincirli-omuz-cantasi",
    brand: "brownie-bag",
    category: "Omuz Çantası",
    title: "Cognac Atelier Zincir Askılı Omuz Çantası",
    slug: "cognac-atelier-zincir-askili-omuz-cantasi",
    description:
      "Yumuşak kapitone dokusu, çift fonksiyonlu altın bronz zincir askısı ve manyetik gizli kapak mekanizmasıyla gündüz toplantılarından akşam davetlerine zahmetsiz geçiş sunar.",
    price: 6250,
    discountPrice: null,
    images: [
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 8,
    featured: true,
    active: true,
    material: "%100 Yumuşak Nappa Deri • Pamuklu Saten Astar",
    dimensions: "Genişlik: 25 cm • Yükseklik: 16 cm • Derinlik: 8 cm",
    variants: [
      {
        name: "Renk",
        options: ["Konyak Kahve", "Espresso", "Bej Krem"],
      },
    ],
    createdAt: "2026-11-14T10:00:00.000Z",
  },
  {
    id: "brownie-bag-velvet-mini-crossbody",
    brand: "brownie-bag",
    category: "Crossbody",
    title: "Milano Minimalist Mini Crossbody Çanta",
    slug: "milano-minimalist-mini-crossbody-canta",
    description:
      "Hafifliği ve fonksiyonel iç bölmeleriyle şehir temposuna zarafet katan Milano Crossbody. Ayarlanabilir deri askısı ve el boyaması kenar işçiliğiyle uzun yıllar formunu korur.",
    price: 4850,
    discountPrice: 4390,
    images: [
      "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1594223274512-ad4803739b7c?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 12,
    featured: true,
    active: true,
    material: "%100 Vaketa Hakiki Deri • Altın Bronz Tokalar",
    dimensions: "Genişlik: 20 cm • Yükseklik: 14 cm • Derinlik: 7 cm",
    variants: [
      {
        name: "Renk",
        options: ["Taba Karamel", "Sütlü Kahve", "Çikolata"],
      },
    ],
    createdAt: "2026-11-16T10:00:00.000Z",
  },
  {
    id: "brownie-bag-caramel-deri-kartlik-cuzdan",
    brand: "brownie-bag",
    category: "Cüzdan & Kartlık",
    title: "Caramel Bifold El Dikişi Deri Cüzdan & Kartlık",
    slug: "caramel-bifold-el-dikisi-deri-cuzdan",
    description:
      "İnce profili, 6 kart yuvası, banknot bölmesi ve sıcak baskı BROWNIE bag imzasıyla günlük lüksün en zarif tamamlayıcısı. Özel bez kese ve hediye kutusuyla gönderilir.",
    price: 1950,
    discountPrice: null,
    images: [
      "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1606503825008-909a67e63c3d?auto=format&fit=crop&w=900&q=85",
    ],
    stock: 18,
    featured: false,
    active: true,
    material: "%100 Tam Sırçalı Dana Derisi • Mumlu İplik El Dikişi",
    dimensions: "Genişlik: 11 cm • Yükseklik: 8.5 cm • İncelik: 1.2 cm",
    variants: [
      {
        name: "Renk",
        options: ["Karamel", "Koyu Espresso"],
      },
    ],
    createdAt: "2026-11-19T10:00:00.000Z",
  },
];
