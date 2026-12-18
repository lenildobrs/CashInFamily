import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = { themeColor: "#063e3b" };

export const metadata: Metadata = {
  applicationName: "Finanças a Dois",
  appleWebApp: { capable: true, title: "Finanças a Dois", statusBarStyle: "default" },
  icons: { apple: { url: "/icons/financas-180.png", sizes: "180x180", type: "image/png" } },
  title: "Finanças a Dois",
  description: "Um espaço tranquilo para cuidar das finanças em conjunto.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
