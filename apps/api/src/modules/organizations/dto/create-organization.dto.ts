import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

/** 조직 생성 요청 DTO */
export class CreateOrganizationDto {
  /** 조직 이름 (필수) */
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}
