import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vida em Família",
    short_name: "Vida",
    start_url: "/hoje",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0f4c4a",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
