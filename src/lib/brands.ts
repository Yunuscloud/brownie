import { BrandId, HeroSlide, ShowcaseTile, SlideTransitionStyle } from "@/types";

export interface BrandConfig {
  id: BrandId;
  name: string;
  displayName: string;
  tagline: string;
  subtitle: string;
  description: string;
  logo: string;
  bg: string;
  surface: string;
  text: string;
  accent: string;
  muted: string;
  border: string;
  isDark: boolean;
  allCategoryLabel: string;
  categories: string[];
  heroImage: string;
  splitImage?: string;
  splitImageOpacity?: number;
  splitOverlayOpacity?: number;
  splitImageBlur?: number;
  ctaText?: string;
  ctaLink?: string;
  heroImageOpacity?: number;
  heroOverlayOpacity?: number;
  showcaseOverlayOpacity?: number;
  showSlides?: boolean;
  slideSwipeEnabled?: boolean;
  slideAutoplaySeconds?: number;
  slideHeight?: number;
  slideTransition?: SlideTransitionStyle;
  slides?: HeroSlide[];
  showShowcase?: boolean;
  showcaseTitle?: string;
  showcaseTiles?: ShowcaseTile[];
}

export const BRANDS: Record<BrandId, BrandConfig> = {
  brownie: {
    id: "brownie",
    name: "BROWNIE",
    displayName: "BROWNIE",
    tagline: "Zamansız Mücevher & Özel Koleksiyon",
    subtitle: "Takı, Bilezik, Kolye, Tesbih & Özel Seri",
    description:
      "Koyu espresso zarafeti ve şampanya altını dokunuşlarıyla tasarlanan el işçiliği aksesuarlar, doğal taş tesbihler ve ikonik mücevherler.",
    logo: "/logos/brownie-logo.png",
    bg: "#241608",
    surface: "#2F1E0E",
    text: "#F8F6F2",
    accent: "#C5A059",
    muted: "#B5A592",
    border: "rgba(197, 160, 89, 0.22)",
    isDark: true,
    allCategoryLabel: "Tüm Aksesuarlar",
    categories: [
      "Tüm Aksesuarlar",
      "Bilezik",
      "Kolye",
      "Tesbih",
      "Yüzük & Özel Seri",
    ],
    heroImage:
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1400&q=85",
    splitImage:
      "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=1400&q=85",
    splitImageOpacity: 42,
    splitOverlayOpacity: 72,
    splitImageBlur: 0,
    ctaText: "Koleksiyonu Gör",
    ctaLink: "/shop/brownie",
    heroImageOpacity: 24,
    heroOverlayOpacity: 82,
    showcaseOverlayOpacity: 78,
    showSlides: true,
    slideSwipeEnabled: true,
    slideAutoplaySeconds: 5,
    slideHeight: 420,
    slideTransition: "fade",
  },
  "brownie-bag": {
    id: "brownie-bag",
    name: "BROWNIE BAG",
    displayName: "BROWNIE BAG",
    tagline: "Lüks Çanta & İtalyan Deri Koleksiyonu",
    subtitle: "Omuz Çantası, El Çantası, Crossbody & Cüzdan",
    description:
      "Sıcak krem ve karamel tonlarında seçkin hakiki deri işçiliği. Gündüzden geceye uzanan kusursuz silüetler ve zamansız çanta tasarımları.",
    logo: "/logos/brownie-bag-logo.png",
    bg: "#FBF5EC",
    surface: "#F3E8D8",
    text: "#5C3A21",
    accent: "#B48349",
    muted: "#876347",
    border: "rgba(107, 68, 35, 0.16)",
    isDark: false,
    allCategoryLabel: "Tüm Çantalar",
    categories: [
      "Tüm Çantalar",
      "Omuz Çantası",
      "El Çantası",
      "Crossbody",
      "Cüzdan & Kartlık",
    ],
    heroImage:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1400&q=85",
    splitImage:
      "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1400&q=85",
    splitImageOpacity: 36,
    splitOverlayOpacity: 74,
    splitImageBlur: 0,
    ctaText: "Koleksiyonu Gör",
    ctaLink: "/shop/brownie-bag",
    heroImageOpacity: 22,
    heroOverlayOpacity: 84,
    showcaseOverlayOpacity: 78,
    showSlides: true,
    slideSwipeEnabled: true,
    slideAutoplaySeconds: 5,
    slideHeight: 420,
    slideTransition: "fade",
  },
};

export function isValidBrand(value: string): value is BrandId {
  return value === "brownie" || value === "brownie-bag";
}
