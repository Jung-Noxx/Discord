import type { ReactNode } from "react";

// 페이지/섹션 상단의 터미널 프롬프트 스타일 제목.
// 프롬프트 기호(>_)만 mono, 제목 본문은 한글 가독성을 위해 sans를 쓴다.
export function SectionTitle({
  title,
  description,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-zinc-50 sm:text-2xl">
          <span className="mr-2 font-mono text-brand">&gt;_</span>
          {title}
        </h1>
        {description ? <p className="mt-2 text-sm text-zinc-400">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
