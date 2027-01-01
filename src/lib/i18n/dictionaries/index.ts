import type { SupportedLocale } from "../config";
import { arDictionary } from "./ar";
import { enDictionary } from "./en";
import { frDictionary } from "./fr";
import { hiDictionary } from "./hi";
import { laDictionary } from "./la";
import { zhDictionary } from "./zh";

export interface AppDictionary {
  common: {
    appName: string;
    language: string;
    save: string;
    cancel: string;
    loading: string;
  };
  nav: {
    dashboard: string;
    permits: string;
    inspections: string;
    aiAssistant: string;
  };
  aiChat: {
    title: string;
    placeholder: string;
    send: string;
    thinking: string;
    error: string;
    billingPaused: string;
    disclaimer: string;
  };
}

const FALLBACK_DICTIONARIES: Record<SupportedLocale, AppDictionary> = {
  ar: arDictionary,
  en: enDictionary,
  fr: frDictionary,
  hi: hiDictionary,
  la: laDictionary,
  zh: zhDictionary,
};

export function getDictionary(locale: SupportedLocale): AppDictionary {
  return FALLBACK_DICTIONARIES[locale] ?? arDictionary;
}