import { Module } from "@nestjs/common";
import { AuditModule } from "../audit/audit.module";
import { AccountsController } from "./accounts.controller";
import { AccountsService } from "./accounts.service";
import { CashTransactionsController } from "./cash-transactions.controller";
import { CashTransactionsService } from "./cash-transactions.service";
import { CashBookService } from "./cash-book.service";
import { FinanceController } from "./finance.controller";
import { DailyCashClosingController } from "./daily-cash-closing.controller";
import { DailyCashClosingService } from "./daily-cash-closing.service";

@Module({
  imports: [AuditModule],
  controllers: [
    AccountsController,
    CashTransactionsController,
    FinanceController,
    DailyCashClosingController,
  ],
  providers: [AccountsService, CashTransactionsService, CashBookService, DailyCashClosingService],
  exports: [AccountsService, CashTransactionsService, CashBookService, DailyCashClosingService],
})
export class FinanceModule {}
