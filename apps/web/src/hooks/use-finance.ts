"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AccountInput, CashTransactionInput } from "@mcms/shared";
import { apiClient } from "@/lib/api-client";
import type { Account, CashBook, CashTransaction, DailyCashClosing, Paginated } from "@/lib/types";

export function useAccounts() {
  return useQuery({
    queryKey: ["accounts"],
    queryFn: () => apiClient.get<Account[]>("finance/accounts"),
  });
}

export function useCreateAccount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AccountInput) => apiClient.post<Account>("finance/accounts", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });
}

export function useCashTransactions(filters: {
  accountId?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
}) {
  return useQuery({
    queryKey: ["cash-transactions", filters],
    queryFn: () =>
      apiClient.get<Paginated<CashTransaction>>("finance/cash-transactions", {
        accountId: filters.accountId,
        from: filters.from,
        to: filters.to,
        page: filters.page,
        pageSize: filters.pageSize,
      }),
  });
}

export function useCreateCashTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CashTransactionInput) =>
      apiClient.post<CashTransaction>("finance/cash-transactions", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["cash-book"] });
    },
  });
}

export function useReverseCashTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => apiClient.post<CashTransaction>(`finance/cash-transactions/${id}/reverse`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["cash-book"] });
    },
  });
}

export function useCashBook(accountCode: string | undefined, from?: string, to?: string) {
  return useQuery({
    queryKey: ["cash-book", accountCode, from, to],
    queryFn: () => apiClient.get<CashBook>("finance/cash-book", { accountCode, from, to }),
  });
}

export function useDailyClosings(filters: { from?: string; to?: string }) {
  return useQuery({
    queryKey: ["daily-closings", filters],
    queryFn: () =>
      apiClient.get<DailyCashClosing[]>("finance/daily-closings", { from: filters.from, to: filters.to }),
  });
}

export function useCreateDailyClosing() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; notes?: string }) =>
      apiClient.post<DailyCashClosing>("finance/daily-closings", input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["daily-closings"] });
      queryClient.invalidateQueries({ queryKey: ["cash-book"] });
    },
  });
}

export interface UpdateCashTransactionInput {
  id: string;
  debitAccountId?: string;
  creditAccountId?: string;
  amount?: number;
  date?: string;
  description?: string;
  isInternalTransfer?: boolean;
}

export function useUpdateCashTransaction() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateCashTransactionInput) =>
      apiClient.patch<CashTransaction>(`finance/cash-transactions/${id}`, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cash-transactions"] });
      queryClient.invalidateQueries({ queryKey: ["cash-book"] });
      queryClient.invalidateQueries({ queryKey: ["audit-logs"] });
    },
  });
}
