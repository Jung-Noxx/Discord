"use client";

import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import { routing } from "@/i18n/routing";

// 현재 경로를 유지한 채 표시 언어(ko/en)만 전환한다.
export function LocaleSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  function handleChange(nextLocale: string) {
    router.replace(pathname, { locale: nextLocale });
  }

  return (
    <select
      aria-label="Locale"
      value={locale}
      onChange={(event) => handleChange(event.target.value)}
      className="rounded-md border border-zinc-700 bg-panel px-2 py-1 font-mono text-sm text-zinc-300 transition-colors hover:border-brand/60"
    >
      {routing.locales.map((loc) => (
        <option key={loc} value={loc}>
          {loc.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
