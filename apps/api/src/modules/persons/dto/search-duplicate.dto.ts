import { IsOptional, IsString, ValidateIf } from "class-validator";

export class SearchDuplicateDto {
  /**
   * Not read here — the controller pulls mosqueId from its own
   * `@Query("mosqueId")` param for resolveMosqueId. Declared here only so
   * the global ValidationPipe's forbidNonWhitelisted doesn't reject it,
   * since `@Query() dto` validates against the whole raw query object.
   */
  @IsOptional()
  @IsString()
  mosqueId?: string;

  @ValidateIf((o: SearchDuplicateDto) => !o.phone)
  @IsString()
  nic?: string;

  @ValidateIf((o: SearchDuplicateDto) => !o.nic)
  @IsString()
  phone?: string;
}
