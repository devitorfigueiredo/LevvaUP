import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LevvaUp",
    short_name: "LevvaUp",
    start_url: "/hoje",
    display: "standalone",
    background_color: "#F5F1E8",
    theme_color: "#28634F",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
