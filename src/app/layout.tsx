import type { ReactNode } from "react";
import { cookies } from "next/headers";
import "./globals.css";
import {
  DEFAULT_LOCALE,
  getLocaleDir,
  isSupportedLocale,
  LOCALE_COOKIE_NAME,
  type SupportedLocale,
} from "@/lib/i18n/config";
import { LocaleProvider } from "@/lib/i18n/context";
import { LanguageProvider } from "@/i18n/LanguageContext";

export default async function RootLayout({ children }: { children: ReactNode }) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  const initialLocale: SupportedLocale = isSupportedLocale(rawLocale)
    ? rawLocale
    : DEFAULT_LOCALE;

  return (
    <html lang={initialLocale} dir={getLocaleDir(initialLocale)}>
      <body>
        <LocaleProvider initialLocale={initialLocale}>
          <LanguageProvider>{children}</LanguageProvider>
        </LocaleProvider>
      </body>
    </html>
  );
}