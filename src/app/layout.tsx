import type { Metadata, Viewport } from "next";
import { Golos_Text, JetBrains_Mono, Onest } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { Header } from "@/components/shell/Header";
import { Footer } from "@/components/shell/Footer";
import "./globals.css";

// docs/design/README.md "Typography": Golos Text for everything (cyrillic-ext carries Kazakh ә ғ қ ң ө ұ ү һ,
// latin-ext carries ₸), JetBrains Mono only for ZEC amounts, pass numbers, addresses.
const golos = Golos_Text({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-golos",
  display: "swap",
});
// Display face (v4): Onest 800 for headlines and the wordmark. Unlike Unbounded it has the Kazakh letters
// (ә ғ қ ң ө ұ ү һ), so Kazakh headlines no longer fall back to a system serif.
const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"], weight: ["700", "800"], variable: "--font-onest", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains", display: "swap" });

const DESCRIPTION = "Tickets, stream donations, courses and memberships paid in shielded ZEC. The money goes straight to the seller, and the pass is a key in your browser.";
const SITE = process.env.ZPASS_PUBLIC_URL || "https://zpass.systm.kz";

// Icons and the share image come from the file conventions next to this file (icon.svg, apple-icon.tsx,
// opengraph-image.tsx).
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  const title = t("descriptor");
  return {
    metadataBase: new URL(SITE),
    // iOS Safari turns digit groups (pass numbers, amounts) into tel: links, which breaks hydration.
    formatDetection: { telephone: false, email: false, address: false },
    title: { default: title, template: "%s · ZPass" },
    description: DESCRIPTION,
    applicationName: "ZPass",
    // Home-screen app on iOS: no Safari chrome, short title under the icon. The status bar stays "default"
    // (dark text on the page colour); "black-translucent" would put white text over the light page.
    appleWebApp: { capable: true, title: "ZPass", statusBarStyle: "default" },
    formatDetection: { telephone: false },
    openGraph: { type: "website", siteName: "ZPass", title, description: DESCRIPTION },
    twitter: { card: "summary_large_image", title, description: DESCRIPTION },
  };
}

export const viewport: Viewport = {
  // "cover" lets env(safe-area-inset-*) work: the header clears the notch and the buy bar the home indicator
  // in the installed app and in the Capacitor shell.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F0" },
    { media: "(prefers-color-scheme: dark)", color: "#100F0C" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${golos.variable} ${onest.variable} ${jetbrains.variable} h-full`}>
      <body className="zp flex min-h-full flex-col">
        <NextIntlClientProvider>
          <Header />
          <div className="flex flex-1 flex-col">{children}</div>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
