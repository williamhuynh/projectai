import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Delivery Hub",
    short_name: "Delivery Hub",
    description:
      "Agentic delivery project hub — projects, status, artefacts, decisions and AI insight.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f5f1",
    theme_color: "#11151c",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
