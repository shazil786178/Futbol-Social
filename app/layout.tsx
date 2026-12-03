import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Bricolage_Grotesque, Onest } from "next/font/google";
import { Suspense } from "react";
import { AdsenseLoader } from "@/components/ads/adsense-loader";
import { LivingBackdrop } from "@/components/atmosphere/living-backdrop";
import { AuthHashHandler } from "@/components/auth/auth-hash-handler";
import { AppChrome } from "@/components/layout/app-chrome";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { QuickRail } from "@/components/layout/quick-rail";
import { ProFlag } from "@/components/pro/pro-flag";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { StayLoopHost } from "@/components/layout/stay-loop-host";
import { PwaRegister } from "@/components/pwa/register-sw";
import { NativeBridge } from "@/components/native/native-bridge";
import {
  DEFAULT_DESCRIPTION,
  DEFAULT_TITLE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo/site";
import "./globals.css";

const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

const body = Onest({
  variable: "--font-body",
  subsets: ["latin"],
});

const score = Big_Shoulders({
  variable: "--font-score",
  subsets: ["latin"],
  weight: ["600", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: "%s",
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  category: "sports",
  keywords: [
    "live football chat",
    "football fan app",
    "match predictions",
    "live scores",
    "Premier League chat",
    "Champions League",
    "football clips",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0f1a",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${body.variable} ${score.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans pb-[calc(3.75rem+env(safe-area-inset-bottom))] lg:pb-0">
        <LivingBackdrop />
        <div className="relative z-10 flex min-h-full flex-1 flex-col">
          <PwaRegister />
          <NativeBridge />
          <AdsenseLoader />
          <Suspense fallback={null}>
            <ProFlag />
          </Suspense>
          <AuthHashHandler />
          <AppChrome header={<SiteHeader />} footer={<SiteFooter />}>
            {children}
          </AppChrome>
          <StayLoopHost />
          <QuickRail />
          <MobileTabBar />
        </div>
      </body>
    </html>
  );
}
