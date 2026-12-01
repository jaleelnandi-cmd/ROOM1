import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./brand.css";

export const metadata: Metadata = {
  title: "StarTech — Guest Register",
  description: "An offline-ready guest register for independent stays. Manage check-ins, rooms, and your team in one place.",
  applicationName: "StarTech",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "StarTech",
  },
  icons: {
    icon: [
      { url: "/icon-192.png?v=3", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png?v=3", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png?v=3", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = { themeColor: "#050B2A", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
