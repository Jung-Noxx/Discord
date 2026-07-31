import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// 요청 경로의 로케일을 감지해 적절한 로케일 라우트로 안내한다.
export default createMiddleware(routing);

export const config = {
  // API 라우트, Next 남부 리소스, 정적 파일을 제외한 모든 경로에 적용한다.
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
