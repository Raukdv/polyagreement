import type { MetadataRoute } from "next";

/** Install metadata for the PWA and the Android app (TWA). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "PolyAgreement",
    short_name: "PolyAgreement",
    description: "Acuerdos claros y a mano: en pareja, en familia, en casa, en el trabajo o en comunidad.",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    categories: ["lifestyle", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      // White on transparent: the small icon of notifications (Android status bar).
      { src: "/icons/badge-96.png", sizes: "96x96", type: "image/png", purpose: "monochrome" },
    ],
  };
}
