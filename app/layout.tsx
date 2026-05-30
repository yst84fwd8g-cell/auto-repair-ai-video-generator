import type { Metadata, Viewport } from "next";
import { PWARegister } from "./pwa-register";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "AI汽修短视频生成器",
  title: "AI汽修短视频生成器",
  description: "为汽修门店快速生成短视频文案",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "AI汽修",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  themeColor: "#14171F",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <PWARegister />
      </body>
    </html>
  );
}
