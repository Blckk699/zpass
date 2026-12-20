// Web app manifest: ZPass installs to the home screen (Android "Install app", iOS "Add to Home Screen") and
// opens on My passes, where the buyer's keys live. No service worker on purpose: payment and status pages
// must always hit the network, so there is nothing to cache offline.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/my",
    name: "ZPass",
    short_name: "ZPass",
    description: "Anonymous passes paid in shielded ZEC. The pass is a key on this device.",
    start_url: "/my",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF7F0",
    theme_color: "#FAF7F0",
    categories: ["finance", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
