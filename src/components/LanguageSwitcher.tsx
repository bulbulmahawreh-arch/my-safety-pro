"use client";

import { useRouter } from "next/navigation";
import { LOCALE_LABELS, SUPPORTED_LOCALES, type SupportedLocale } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/context";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const router = useRouter();
  const { locale, setLocale, dict } = useLocale();

  const handleChange = (next: SupportedLocale) => {
    setLocale(next);
    router.refresh();
  };

  return (
    <label className={`inline-flex items-center gap-2 text-xs ${className}`}>
      <span className="sr-only">{dict.common.language}</span>
      <select
        value={locale}
        onChange={(e) => handleChange(e.target.value as SupportedLocale)}
        aria-label={dict.common.language}
        className="rounded border bg-white px-2 py-1 text-slate-800"
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_LABELS[code]}
          </option>
        ))}
      </select>
    </label>
  );
}