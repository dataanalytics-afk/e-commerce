import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { ToastProvider } from "@/lib/toast";
import ThemeProvider from "@/components/ThemeProvider";
import { siteUrl } from "@/lib/seo";

const brandSans = Plus_Jakarta_Sans({
  variable: "--font-brand",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  preload: false,
});

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#121212" }],
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Oltimo – Premium Oils, Tyres & Batteries",
  description:
    "Explore Oltimo lubricants and enquire about batteries and tyres from Oltimo Lubes & Chemicals in Gurugram.",
  openGraph: { type: "website", siteName: "Oltimo", title: "Oltimo | Lubricants, Batteries & Tyres", description: "Explore Oltimo lubricants and enquire about batteries and tyres.", url: siteUrl, images: [{ url: "/brand/oltimo-logo-original.jpg", width: 887, height: 207, alt: "Oltimo" }] },
  twitter: { card: "summary_large_image", images: ["/brand/oltimo-logo-original.jpg"] },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${brandSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <ThemeProvider>
          <AuthProvider>
            <CartProvider>
              <ToastProvider>{children}</ToastProvider>
            </CartProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
