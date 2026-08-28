import { Type } from "class-transformer";
import { IsDate, IsInt, IsOptional, IsString, Min } from "class-validator";

export class QueryAuditLogDto {
  /**
   * Not read here — the controller pulls mosqueId from its own
   * `@Query("mosqueId")` param for resolveMosqueId. Declared here only so
   * the global ValidationPipe's forbidNonWhitelisted doesn't reject it,
   * since `@Query() dto` validates against the whole raw query object.
   */
  @IsOptional()
  @IsString()
  mosqueId?: string;

  @IsOptional()
  @IsString()
  entityType?: string;

  @IsOptional()
  @IsString()
  entityId?: string;

  @IsOptional()
  @IsString()
  actorId?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize?: number;
}
