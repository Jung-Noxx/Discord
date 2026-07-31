import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/** 멤버 목록 커서 페이지네이션 쿼리 DTO */
export class ListMembersQueryDto {
  /** 다음 페이지 커서 (이전 응답의 nextCursor, 첫 페이지는 생략) */
  @IsOptional()
  @IsString()
  cursor?: string;

  /** 페이지 크기 (기본 50, 최대 200) */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(200)
  limit: number = 50;
}
