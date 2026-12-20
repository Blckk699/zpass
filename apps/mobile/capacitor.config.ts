import type { CapacitorConfig } from "@capacitor/cli";

// The shells are thin: the WebView loads the live site, so every deploy reaches the apps without a store
// release. ZPASS_URL points a debug build at a staging server or a dev machine (http://<lan-ip>:3000).
const url = process.env.ZPASS_URL ?? "https://zpass.systm.kz/my";
// hostname, not host: Capacitor matches allowNavigation against the host without the port.
const host = new URL(url).hostname;

const config: CapacitorConfig = {
  appId: "kz.systm.zpass",
  appName: "ZPass",
  webDir: "www",
  server: {
    url,
    cleartext: url.startsWith("http://"),
    // Only ZPass pages stay inside the app. Everything else (zcash: wallet links, explorers, Telegram)
    // is handed to the system, which opens the wallet or the browser.
    allowNavigation: [host],
  },
  backgroundColor: "#FAF7F0",
  ios: { contentInset: "never" },
  android: { allowMixedContent: false },
};

export default config;
