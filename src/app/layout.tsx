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

export const metadata: Metadata = {
  title: "BROWNİE & BROWNIE bag | Lüks Aksesuar, Takı, Tesbih & Çanta Koleksiyonu",
  description:
    "BROWNİE el işçiliği takı, bilezik, kolye, tesbih koleksiyonu ve BROWNIE bag lüks hakiki deri çanta dünyasını keşfedin. WhatsApp hızlı sipariş ve PayTR güvencesiyle.",
  keywords: [
    "BROWNİE",
    "BROWNIE bag",
    "lüks çanta",
    "hakiki deri çanta",
    "kehribar tesbih",
    "altın kaplama bilezik",
    "lüks aksesuar",
  ],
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
  return (
    <html lang="tr" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="font-sans antialiased selection:bg-[#C5A059] selection:text-[#241608]">
        <StoreProvider>
          {children}
          <CartDrawer />
          <FloatingWhatsApp />
        </StoreProvider>
      </body>
    </html>
  );
}
