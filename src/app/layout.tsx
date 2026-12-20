import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/SiteHeader";
import { pageMetadata, siteName } from "@/lib/metadata";

const siteDescription =
  "予約システムなどの要件からAPIとデータベースを設計し、自分の回答を設計例と比べられます。";

export const metadata: Metadata = {
  ...pageMetadata(siteName, siteDescription, "/"),
  title: {
    default: siteName,
    template: `%s | ${siteName}`,
  },
  applicationName: siteName,
  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      {
        url: "/icon.png",
        type: "image/png",
        sizes: "512x512",
      },
    ],
    apple: [
      {
        url: "/apple-icon.png",
        type: "image/png",
        sizes: "180x180",
      },
    ],
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2563eb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja">
      <body>
        <a className="bypass" href="#main">
          本文へ移動
        </a>
        <SiteHeader />
        <main id="main" className="shell" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-foot shell">
          <span>設計道場</span>
          <span>回答はこのブラウザに保存されます。同じブラウザを使う人も読めます。</span>
        </footer>
      </body>
    </html>
  );
}
