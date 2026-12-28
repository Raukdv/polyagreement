import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { ServiceWorkerRegister } from "@/components/service-worker";
import { SiteFooter } from "@/components/site-footer";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { WebAnalytics } from "@/components/web-analytics";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import "../globals.css";

const geistSans = Geist({ variable: "--font-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

// Browser and status bar color; ThemeProvider follows a theme picked in the app.
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#100e14" },
  ],
};

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = getDictionary(lang);
  // Same-site pages get only the origin as referrer: an invitation or
  // `next` in the previous URL never travels on (pages with a token in
  // their own URL use "no-referrer").
  return {
    title: dict.meta.title,
    description: dict.meta.description,
    referrer: "strict-origin",
    appleWebApp: { title: dict.meta.title, statusBarStyle: "default" },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = getDictionary(lang);

  return (
    // suppressHydrationWarning: the theme script sets the `dark` class before React loads.
    <html lang={lang} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col bg-muted/40 font-sans text-foreground">
        <ThemeProvider>
          {children}
          <SiteFooter lang={lang} dict={dict} />
          <Toaster position="top-center" richColors />
        </ThemeProvider>
        <WebAnalytics />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
