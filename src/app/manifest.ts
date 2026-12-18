import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Finanças a Dois",
    short_name: "Finanças",
    description: "Contas, receitas e despesas do casal.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f8f7",
    theme_color: "#063e3b",
    icons: [
      { src: "/icons/financas-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/financas-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/financas-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
