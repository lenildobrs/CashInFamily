import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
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
