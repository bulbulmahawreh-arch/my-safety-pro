export const SUPPORTED_LOCALES = ["ar", "en", "fr", "hi", "la", "zh"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = "ar";
export const LOCALE_COOKIE_NAME = "msp_locale";
export const RTL_LOCALES = new Set<SupportedLocale>(["ar"]);

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  ar: "العربية",
  en: "English",
  fr: "Français",
  hi: "हिन्दी",
  la: "Latina",
  zh: "简体中文",
};

export function isSupportedLocale(value: string | undefined | null): value is SupportedLocale {
  return Boolean(value && (SUPPORTED_LOCALES as readonly string[]).includes(value));
}

export function getLocaleDir(locale: SupportedLocale): "rtl" | "ltr" {
  return RTL_LOCALES.has(locale) ? "rtl" : "ltr";
}