"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { ar, Dictionary } from "./ar";
import { en } from "./en";

import type { SupportedLocale } from "@/lib/i18n/config";
export type Locale = SupportedLocale;

interface LanguageContextType {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Dictionary;
  setLocale: (lang: Locale) => void;
  toggleLocale: () => void;
  dict: Dictionary;
}

const SUPPORTED_LOCALES_CTX = new Set<Locale>(["ar", "en", "fr", "hi", "la", "zh"]);

const EXTRA_DICT_OVERRIDES: Record<Exclude<Locale, "ar" | "en">, Partial<Dictionary>> = {
  fr: {
    appTitle: "My Safety Pro",
    appSubtitle: "Gestion de la sécurité et de la santé au travail",
    switchLangLabel: "Langue",
    tabs: { ...en.tabs, permits: "Permis et équipements", risk: "Analyse des risques" },
    common: { ...en.common, exportCsv: "Exporter CSV" },
  },
  hi: {
    appTitle: "My Safety Pro",
    appSubtitle: "व्यावसायिक सुरक्षा और स्वास्थ्य प्रबंधन",
    switchLangLabel: "भाषा",
    tabs: { ...en.tabs, permits: "परमिट और उपकरण", risk: "जोखिम विश्लेषण" },
    common: { ...en.common, exportCsv: "CSV निर्यात करें" },
  },
  la: {
    appTitle: "My Safety Pro",
    appSubtitle: "Administratio salutis et securitatis",
    switchLangLabel: "Lingua",
    tabs: { ...en.tabs, permits: "Permissus et instrumenta", risk: "Analysis periculorum" },
    common: { ...en.common, exportCsv: "Exportare CSV" },
  },
  zh: {
    appTitle: "My Safety Pro",
    appSubtitle: "职业安全与健康管理",
    switchLangLabel: "语言",
    tabs: { ...en.tabs, permits: "许可与设备", risk: "风险分析" },
    common: { ...en.common, exportCsv: "导出 CSV" },
  },
};
function resolveDictionary(locale: Locale): Dictionary {
  if (locale === "ar") return ar;
  if (locale === "en") return en;
  const ov = EXTRA_DICT_OVERRIDES[locale];
  return {
    ...en,
    ...ov,
    tabs: { ...en.tabs, ...(ov?.tabs ?? {}) },
    common: { ...en.common, ...(ov?.common ?? {}) },
    stats: { ...en.stats, ...(ov?.stats ?? {}) },
    nav: { ...en.nav, ...(ov?.nav ?? {}) },
    ui: { ...en.ui, ...(ov?.ui ?? {}) },
    mobileHome: { ...en.mobileHome, ...(ov?.mobileHome ?? {}) },
    mobileNav: { ...en.mobileNav, ...(ov?.mobileNav ?? {}) },
  };
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");

  useEffect(() => {
    const saved = localStorage.getItem("msp_locale") as Locale | null;
    if (saved && SUPPORTED_LOCALES_CTX.has(saved)) {
      setLocaleState(saved);
    }
  }, []);

  useEffect(() => {
    const dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    localStorage.setItem("msp_locale", locale);
  }, [locale]);

  const applyLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem("msp_locale", next);
      document.documentElement.lang = next;
      document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    } catch {}
  };
    useEffect(() => {
    const onLocaleChange = (e: Event) => {
      const next = (e as CustomEvent<Locale>).detail;
      if (next) {
        setLocaleState(next);
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
      }
    };
    window.addEventListener("msp:locale-change", onLocaleChange);
    return () => window.removeEventListener("msp:locale-change", onLocaleChange);
  }, []);
const setLocale = (lang: Locale) => applyLocale(lang);
  const toggleLocale = () => applyLocale(locale === "ar" ? "en" : "ar");

  const activeDict = resolveDictionary(locale);
  const value: LanguageContextType = {
    locale,
    dir: locale === "ar" ? "rtl" : "ltr",
    t: activeDict,
    dict: activeDict,
    setLocale,
    toggleLocale,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
