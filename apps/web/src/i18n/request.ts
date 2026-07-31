import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// 요청마다 로케일을 확정하고 해당 메시지 파일을 불러온다.
// 지원하지 않는 로케일이면 기본 로케일(한국어)로 되돌린다.
export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale =
    requested && (routing.locales as readonly string[]).includes(requested)
      ? requested
      : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
