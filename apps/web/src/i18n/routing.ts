import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";

// 지원 로케일 정의. 한국어를 기본으로 하고, URL에 항상 로케일 접두사를 둔다 (/ko/..., /en/...).
export const routing = defineRouting({
  locales: ["ko", "en"],
  defaultLocale: "ko",
  localePrefix: "always",
});

// 로케일을 인식하는 네비게이션 API. 앱 전체에서 next/link 대신 이 Link를 사용한다.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
