import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { validateEnv } from "./config/env.schema";
import { EncryptionModule } from "./common/encryption/encryption.module";
import { PrismaModule } from "./common/prisma/prisma.module";
import { RoleAwareSerializerInterceptor } from "./common/serialization/role-aware-serializer.interceptor";
import { AuthModule } from "./modules/auth/auth.module";
import { JwtAuthGuard } from "./modules/auth/guards/jwt-auth.guard";
import { RolesGuard } from "./modules/auth/guards/roles.guard";
import { UsersModule } from "./modules/users/users.module";
import { PersonsModule } from "./modules/persons/persons.module";
import { FamiliesModule } from "./modules/families/families.module";
import { WelfareModule } from "./modules/welfare/welfare.module";
import { GnDivisionsModule } from "./modules/gn-divisions/gn-divisions.module";
import { MosquesModule } from "./modules/mosques/mosques.module";
import { EducationModule } from "./modules/education/education.module";
import { DocumentsModule } from "./modules/documents/documents.module";
import { CollectionsModule } from "./modules/collections/collections.module";
import { FinanceModule } from "./modules/finance/finance.module";
import { AuditModule } from "./modules/audit/audit.module";
import { HealthModule } from "./modules/health/health.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    EncryptionModule,
    PrismaModule,
    AuthModule,
    UsersModule,
    PersonsModule,
    FamiliesModule,
    WelfareModule,
    GnDivisionsModule,
    MosquesModule,
    EducationModule,
    DocumentsModule,
    CollectionsModule,
    FinanceModule,
    AuditModule,
    HealthModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_INTERCEPTOR, useClass: RoleAwareSerializerInterceptor },
  ],
})
export class AppModule {}
