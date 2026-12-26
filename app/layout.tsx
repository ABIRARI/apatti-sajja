import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "@fontsource/noto-sans-devanagari/800.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { ContentProvider } from "@/components/ContentProvider";
import { defaultSettings } from "@/lib/seed";

export const metadata: Metadata = {
  title: defaultSettings.app_name,
  description: defaultSettings.tagline,
  applicationName: defaultSettings.app_name,
  manifest: process.env.STATIC_EXPORT === "1" ? "/manifest.webmanifest" : "/api/manifest",
  icons: { icon: "/icons/icon-192.png", apple: "/icons/icon-192.png" },
  appleWebApp: { capable: true, title: defaultSettings.app_name },
};

export const viewport: Viewport = { themeColor: defaultSettings.color_primary, width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="mr">
      <body className="font-sans antialiased">
        <ContentProvider>{children}</ContentProvider>
      </body>
    </html>
  );
}
