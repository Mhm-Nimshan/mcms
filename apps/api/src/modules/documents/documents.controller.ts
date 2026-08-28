import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Response } from "express";
import { memoryStorage } from "multer";
import { Role } from "@prisma/client";
import { resolveMosqueId } from "../../common/tenancy/resolve-mosque-id.util";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { Roles } from "../auth/decorators/roles.decorator";
import { RolesGuard } from "../auth/guards/roles.guard";
import { AuthenticatedUser } from "../auth/types/jwt-payload.type";
import { DocumentsService } from "./documents.service";
import { UploadDocumentDto } from "./dto/upload-document.dto";

@Controller("documents")
@UseGuards(RolesGuard)
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  @UseInterceptors(FileInterceptor("file", { storage: memoryStorage() }))
  upload(
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadDocumentDto,
    @Query("mosqueId") mosqueId?: string,
  ) {
    if (!file) throw new BadRequestException("file is required");
    return this.documents.upload(resolveMosqueId(user, mosqueId), user.userId, file, dto);
  }

  @Get()
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query("familyId") familyId?: string,
    @Query("personId") personId?: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.documents.list(resolveMosqueId(user, mosqueId), { familyId, personId });
  }

  @Get(":id/download")
  async download(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Res({ passthrough: false }) res: Response,
    @Query("mosqueId") mosqueId?: string,
  ): Promise<void> {
    const file = await this.documents.getFileForDownload(resolveMosqueId(user, mosqueId), id);
    const safeFilename = file.originalFilename.replace(/["\r\n\x00-\x1f]/g, "");
    res.setHeader("Content-Type", file.mimeType);
    res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"`);
    res.sendFile(file.absolutePath);
  }

  @Get(":id")
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.documents.findByIdOrThrow(resolveMosqueId(user, mosqueId), id);
  }

  @Delete(":id")
  @Roles(Role.SUPER_ADMIN, Role.MOSQUE_ADMIN, Role.REGISTRATION_OFFICER)
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param("id") id: string,
    @Query("mosqueId") mosqueId?: string,
  ) {
    return this.documents.remove(resolveMosqueId(user, mosqueId), id);
  }
}
