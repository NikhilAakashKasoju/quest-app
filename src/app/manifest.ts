import type { MetadataRoute } from "next";
import { APP_NAME, IVORY } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: APP_NAME,
    short_name: APP_NAME,
    description: "Six teams, one whole.",
    start_url: "/",
    display: "standalone",
    background_color: IVORY,
    theme_color: IVORY,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      { src: "/icons/quest-app-mark.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
