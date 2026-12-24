import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/lib/auth/AuthProvider";
import { ThemeBoot } from "@/components/theme/ThemeBoot";
import { brand } from "@/lib/brand";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800"],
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

export const metadata: Metadata = {
  title: `${brand.name} · ${brand.tagline}`,
  description: brand.productLine,
  icons: {
    icon: [
      { url: "/brand/lexia-favicon.svg", type: "image/svg+xml" },
      { url: "/brand/lexia-favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/brand/lexia-favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: "/brand/lexia-favicon-180.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${jakarta.variable} ${inter.variable} ${plexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-background font-sans text-foreground">
        <ThemeBoot />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
