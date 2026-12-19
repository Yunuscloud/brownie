import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { CartDrawer } from "@/components/CartDrawer";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://brownieluxury.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "BROWNIE & BROWNIE BAG | Lüks Aksesuar, Takı, Tesbih & Çanta Koleksiyonu",
    template: "%s | BROWNIE & BROWNIE BAG",
  },
  description:
    "BROWNIE el işçiliği takı, bilezik, kolye, tesbih koleksiyonu ve BROWNIE BAG lüks hakiki deri çanta dünyasını keşfedin. WhatsApp hızlı sipariş ve güvenli alışveriş.",
  keywords: [
    "BROWNIE",
    "BROWNIE BAG",
    "lüks çanta",
    "hakiki deri çanta",
    "kehribar tesbih",
    "altın kaplama bilezik",
    "lüks aksesuar",
  ],
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: "BROWNIE & BROWNIE BAG",
    title:
      "BROWNIE & BROWNIE BAG | Lüks Aksesuar, Takı, Tesbih & Çanta Koleksiyonu",
    description:
      "BROWNIE el işçiliği takı, bilezik, kolye, tesbih koleksiyonu ve BROWNIE BAG lüks hakiki deri çanta dünyasını keşfedin.",
  },
  twitter: {
    card: "summary_large_image",
    title: "BROWNIE & BROWNIE BAG",
    description:
      "El işçiliği lüks takı, aksesuar ve hakiki İtalyan deri çanta koleksiyonu.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#241608",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "BROWNIE & BROWNIE BAG",
    url: SITE_URL,
    logo: `${SITE_URL}/logos/brownie-logo.png`,
    description:
      "BROWNIE el işçiliği takı, bilezik, kolye, tesbih koleksiyonu ve BROWNIE BAG lüks hakiki deri çanta dünyası.",
  };

  return (
    <html lang="tr" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="font-sans antialiased selection:bg-[#C5A059] selection:text-[#241608]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
        />
        <StoreProvider>
          {children}
          <CartDrawer />
          <FloatingWhatsApp />
        </StoreProvider>
      </body>
    </html>
  );
}
