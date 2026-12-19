export type BrandId = "brownie" | "brownie-bag";

export interface ProductVariant {
  name: string; // e.g., "Renk", "Beden", "Taş Boyutu"
  options: string[];
}

export interface Product {
  id: string;
  brand: BrandId;
  category: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  discountPrice?: number | null;
  images: string[];
  stock: number;
  featured: boolean;
  active: boolean;
  material?: string;
  dimensions?: string;
  variants?: ProductVariant[];
  createdAt: string; // ISO string
}

export interface CartItem {
  productId: string;
  brand: BrandId;
  title: string;
  price: number;
  image: string;
  quantity: number;
  selectedVariants: Record<string, string>;
}

export type PaymentMethod = "paytr" | "whatsapp" | "iban";
export type PaymentStatus =
  | "paid"
  | "pending_whatsapp"
  | "pending_paytr"
  | "pending_iban"
  | "failed";
export type OrderStatus = "preparing" | "shipped" | "delivered" | "cancelled";

export interface Order {
  id: string;
  merchantOid?: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress: string;
  city: string;
  note?: string;
  items: CartItem[];
  subtotal: number;
  shippingCost: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  createdAt: string;
}

export type SlideTransitionStyle = "fade" | "slide" | "zoom" | "blur";

export type ShowcaseTextPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "center"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export type ShowcaseFontFamily = "serif" | "sans" | "mono";

export interface HeroSlide {
  id: string;
  title: string;
  subtitle?: string;
  buttonText?: string;
  image: string;
  linkUrl: string;
  imageOpacity?: number; // 0 - 100
  overlayOpacity?: number; // 0 - 95
  textAlign?: "left" | "center" | "right";
  active: boolean;
}

export interface ShowcaseTile {
  id: string;
  title: string;
  subtitle?: string;
  image: string;
  category?: string;
  linkUrl?: string;
  imageOpacity?: number; // 0 - 100
  overlayOpacity?: number; // 0 - 95
  textPosition?: ShowcaseTextPosition;
  fontFamily?: ShowcaseFontFamily;
  titleSize?: number; // px (14 - 36)
  subtitleSize?: number; // px (9 - 18)
  titleColor?: string;
  subtitleColor?: string;
}

export interface BrandThemeOverride {
  displayName: string;
  tagline: string;
  subtitle: string;
  description: string;
  heroImage: string;
  logo: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  muted: string;
  categories: string[];
  // Entry Split-Screen (/) customization
  splitImage?: string;
  splitImageOpacity?: number; // 0 - 100
  splitOverlayOpacity?: number; // 0 - 95
  splitImageBlur?: number; // 0 - 12 px
  ctaText?: string;
  ctaLink?: string;
  // Hero Banner & Showcase opacity customization
  heroImageOpacity?: number; // 0 - 100
  heroOverlayOpacity?: number; // 0 - 95
  showcaseOverlayOpacity?: number; // 0 - 95
  // Top Hero Slides
  showSlides?: boolean;
  slideSwipeEnabled?: boolean;
  slideAutoplaySeconds?: number; // 0 (manual) | 3 | 5 | 7
  slideHeight?: number; // px (280 - 580)
  slideTransition?: SlideTransitionStyle;
  slides?: HeroSlide[];
  // Editorial Showcase Collage
  showShowcase?: boolean;
  showcaseTitle?: string;
  showcaseTiles?: ShowcaseTile[];
}

export type DeviceKind = "desktop" | "tablet" | "mobile";
export type CardHoverAnimation =
  | "none"
  | "zoom"
  | "lift"
  | "glow"
  | "tilt"
  | "frame";
export type ButtonHoverAnimation =
  | "none"
  | "shine"
  | "fill"
  | "lift"
  | "scale"
  | "glow";
export type WhatsAppPosition =
  | "bottom-right"
  | "bottom-left"
  | "top-right"
  | "top-left";
export type WhatsAppButtonStyle = "pill" | "icon" | "minimal";
export type HeroLayoutStyle = "editorial" | "minimal" | "centered";
export type HeaderSurfaceStyle = "glass" | "solid" | "minimal";
export type CardSurfaceStyle = "clean" | "bordered" | "elevated";

export interface DeviceThemeOverride {
  announcementText?: string;
  showAnnouncementBar?: boolean;
  headerHeight?: number;
  logoWidth?: number;
  heroTitleSize?: number;
  heroPaddingY?: number;
  gridColumns?: 1 | 2 | 3 | 4;
  cardGap?: number;
  cardBorderRadius?: number;
  cardTitleSize?: number;
  cardPriceSize?: number;
  showSearchBar?: boolean;
  showQuickAddButton?: boolean;
  showStockBadges?: boolean;
  showFloatingWhatsApp?: boolean;
  whatsappPosition?: WhatsAppPosition;
}

export interface SiteLayoutSettings {
  gridColumnsDesktop: 2 | 3 | 4;
  gridColumnsTablet?: 2 | 3;
  gridColumnsMobile: 1 | 2;
  activeGridColumns?: 1 | 2 | 3 | 4;
  cardBorderRadius: number; // px (0 - 32)
  cardGap: number; // px (8 - 40)
  cardPadding: number; // px (0 - 24)
  cardAspectRatio: "3/4" | "4/5" | "1/1" | "4/3";
  cardTitleSize: number; // px (14 - 24)
  cardPriceSize: number; // px (12 - 22)
  heroPaddingY: number; // px (24 - 120)
  heroTitleSize: number; // px (28 - 64)
  headerHeight: number; // px (56 - 96)
  logoWidth: number; // px (80 - 180)
  buttonBorderRadius: number; // px (0 - 999)
  containerMaxWidth: number; // px (1024 - 1536)
  showAnnouncementBar: boolean;
  showSearchBar: boolean;
  showQuickAddButton: boolean;
  showStockBadges: boolean;
  showFloatingWhatsApp: boolean;
  // Rich customization & animation variety
  cardHoverAnimation?: CardHoverAnimation;
  buttonHoverAnimation?: ButtonHoverAnimation;
  cardStyle?: CardSurfaceStyle;
  heroStyle?: HeroLayoutStyle;
  headerStyle?: HeaderSurfaceStyle;
  whatsappPosition?: WhatsAppPosition;
  whatsappStyle?: WhatsAppButtonStyle;
}

export interface FooterSettings {
  showTrustBar: boolean;
  trust1Title: string;
  trust1Desc: string;
  trust2Title: string;
  trust2Desc: string;
  trust3Title: string;
  trust3Desc: string;
  aboutText?: string;
  whatsappLinkLabel: string;
  instagramLinkLabel: string;
  collectionsHeading: string;
  infoHeading: string;
  legalDistanceSalesLabel: string;
  legalReturnsLabel: string;
  legalKvkkLabel: string;
  otherBrandHeading: string;
  otherBrandButtonSuffix: string;
  copyrightText: string;
  splitViewLinkLabel: string;
  adminLinkLabel: string;
}

export interface SiteCopySettings {
  splitDragHint: string;
  headerCartLabel: string;
  searchPlaceholder: string;
  sortFeaturedLabel: string;
  sortPriceAscLabel: string;
  sortPriceDescLabel: string;
  addToCartLabel: string;
  addedToCartLabel: string;
  outOfStockLabel: string;
  quickViewLabel: string;
  discountBadgeLabel: string;
  featuredBadgeLabel: string;
  emptyFilterTitle: string;
  emptyFilterDesc: string;
  emptyFilterResetLabel: string;
  spotlightEyebrow: string;
  spotlightButtonLabel: string;
  whatsappTopLabel: string;
  whatsappMainLabel: string;
}

export interface SiteThemeSettings {
  layout: SiteLayoutSettings;
  brands: Record<BrandId, BrandThemeOverride>;
  deviceOverrides?: Partial<Record<DeviceKind, DeviceThemeOverride>>;
  footer?: FooterSettings;
  copy?: SiteCopySettings;
}

export interface IbanPaymentSettings {
  enabled: boolean;
  bankName: string;
  accountHolder: string;
  iban: string;
  note?: string;
}

export interface StoreSettings {
  storeName?: string;
  whatsappNumber: string; // e.g., "905551234567"
  announcementText: string;
  freeShippingLimit: number;
  shippingFee: number;
  paytrEnabled: boolean;
  ibanInfo?: IbanPaymentSettings;
  storeEmail?: string;
  instagramUrl?: string;
  theme?: SiteThemeSettings;
}

export type AdminRole = "super_admin" | "editor" | "viewer";

export interface AdminUser {
  id: string;
  username: string;
  password: string;
  fullName: string;
  email?: string;
  role: AdminRole;
  active: boolean;
  createdAt: string;
}

export interface DiscountCoupon {
  id: string;
  code: string;
  type: "percentage" | "fixed";
  value: number;
  minCartAmount: number;
  brand: "all" | BrandId;
  active: boolean;
  createdAt: string;
}
