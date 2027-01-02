import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Newsreader, Plus_Jakarta_Sans } from "next/font/google";
import { brand } from "@/lib/brand";
import { brandAsset } from "@/lib/brand-assets";
import { DEFAULT_OG, SITE_NAME, SITE_URL } from "@/lib/seo/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

/** Serif de los saludos de Inicio y Alexia. Sin precarga: la web pública no la usa ni la descarga. */
const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  weight: "variable",
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: `${brand.name} · ${brand.tagline}`,
  description: `${brand.productLine} en Perú, con la asistente jurídica Alexia y fuentes verificables.`,
  openGraph: { type: "website", locale: "es_PE", siteName: SITE_NAME, images: [{ url: DEFAULT_OG, width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: [DEFAULT_OG] },
  formatDetection: { telephone: false, email: false, address: false },
  icons: {
    icon: [
      { url: brandAsset("/brand/lexia-favicon.svg"), type: "image/svg+xml" },
      { url: brandAsset("/brand/lexia-favicon-32.png"), sizes: "32x32", type: "image/png" },
      { url: brandAsset("/brand/lexia-favicon-16.png"), sizes: "16x16", type: "image/png" },
    ],
    apple: brandAsset("/brand/lexia-favicon-180.png"),
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-PE"
      className={`${jakarta.variable} ${inter.variable} ${plexMono.variable} ${newsreader.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
