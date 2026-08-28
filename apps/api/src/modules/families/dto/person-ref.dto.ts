import { Type } from "class-transformer";
import { IsIn, IsUUID, ValidateIf, ValidateNested } from "class-validator";
import { CreatePersonDto } from "../../persons/dto/create-person.dto";

/** Step 1 (and step-4 member) "attach existing or capture new" picker. */
export class PersonRefDto {
  @IsIn(["EXISTING", "NEW"])
  mode!: "EXISTING" | "NEW";

  @ValidateIf((o: PersonRefDto) => o.mode === "EXISTING")
  @IsUUID()
  personId?: string;

  @ValidateIf((o: PersonRefDto) => o.mode === "NEW")
  @ValidateNested()
  @Type(() => CreatePersonDto)
  person?: CreatePersonDto;
}
