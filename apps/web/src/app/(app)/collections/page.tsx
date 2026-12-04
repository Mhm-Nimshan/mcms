"use client";

import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  cancelCollectionPaymentSchema,
  collectionPaymentSchema,
  collectionTypeSchema,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  type CollectionPaymentInput,
  type CollectionTypeInput,
  type PaymentStatus,
} from "@mcms/shared";
import { useCurrentUser } from "@/hooks/use-auth";
import { LEDGER_EDIT_ROLES, hasRole } from "@/lib/permissions";
import { EditPaymentDialog } from "@/components/collections/edit-payment-dialog";
import { useFamilies } from "@/hooks/use-families";
import {
  useCancelCollectionPayment,
  useCollectionPayments,
  useCollectionTypes,
  useCreateCollectionPayment,
  useCreateCollectionType,
} from "@/hooks/use-collections";
import type { CollectionPayment, FamilySummary } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlusCircle, Settings2 } from "lucide-react";

const PAGE_SIZE = 20;

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

function errorMessage(err: unknown, fallback: string) {
  return err instanceof Error ? err.message : fallback;
}

function statusBadgeVariant(status: PaymentStatus): "success" | "secondary" | "destructive" {
  if (status === "COMPLETED") return "success";
  if (status === "REVERSED") return "destructive";
  return "secondary";
}

// These forms validate against the shared Zod schemas at runtime (via
// zodResolver below) — personId/paidAt/isActive are simply never collected
// in the UI since they're optional/defaulted server-side. The form value
// types are plain TS `Omit`s of the shared package's pre-computed
// `z.infer` exports (NOT a fresh `z.infer`/`.omit()` computed here) — doing
// the zod inference inside this package instead of reusing the shared
// export blows up into a "Type instantiation is excessively deep" error
// once the schema crosses the compiled @mcms/shared .d.ts boundary.
type PaymentFormValues = Omit<CollectionPaymentInput, "personId" | "paidAt">;
type CollectionTypeFormValues = Omit<CollectionTypeInput, "isActive">;
type CancelFormValues = { reason: string };

// @hookform/resolvers@5's zodResolver return type doesn't line up with an
// explicit `useForm<T>` generic once the schema has a `.coerce()`/`.default()`
// field (their input/output types differ) — a pre-existing mismatch between
// this repo's zod@3 and @hookform/resolvers@5 versions also visible in
// step-financials.tsx and new-transaction-dialog.tsx. Cast through
// `unknown` at the point of use rather than fighting the generics; the
// runtime behaviour (zodResolver validating against the real schema) is
// unaffected.
function asResolver<T extends Record<string, unknown>>(resolver: unknown): Resolver<T> {
  return resolver as unknown as Resolver<T>;
}

export default function CollectionsPage() {
  const { data: currentUser } = useCurrentUser();
  const canManageTypes = currentUser?.role === "SUPER_ADMIN" || currentUser?.role === "MOSQUE_ADMIN";
  const canEditPayments = hasRole(currentUser?.role, LEDGER_EDIT_ROLES);

  const [statusFilter, setStatusFilter] = useState<"ALL" | PaymentStatus>("ALL");
  const [page, setPage] = useState(1);
  const paymentsQuery = useCollectionPayments({
    status: statusFilter === "ALL" ? undefined : statusFilter,
    page,
    pageSize: PAGE_SIZE,
  });
  const totalPages = paymentsQuery.data
    ? Math.max(1, Math.ceil(paymentsQuery.data.total / PAGE_SIZE))
    : 1;

  const [recordOpen, setRecordOpen] = useState(false);
  const [typesOpen, setTypesOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<CollectionPayment | null>(null);
  const [editTarget, setEditTarget] = useState<CollectionPayment | null>(null);
  const [receiptTarget, setReceiptTarget] = useState<CollectionPayment | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Collections</h1>
          <p className="text-sm text-muted-foreground">
            {paymentsQuery.data
              ? `${paymentsQuery.data.total} payment${paymentsQuery.data.total === 1 ? "" : "s"} recorded`
              : "Loading…"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setTypesOpen(true)}>
            <Settings2 className="h-4 w-4" />
            Manage collection types
          </Button>
          <Button onClick={() => setRecordOpen(true)}>
            <PlusCircle className="h-4 w-4" />
            Record payment
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="mb-4 max-w-xs">
            <Label className="text-xs">Status</Label>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as "ALL" | PaymentStatus);
                setPage(1);
              }}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All</SelectItem>
                {PAYMENT_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.charAt(0) + status.slice(1).toLowerCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Family</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Receipt #</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paymentsQuery.isLoading &&
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={8}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!paymentsQuery.isLoading && paymentsQuery.data?.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                    No payments found.
                  </TableCell>
                </TableRow>
              )}
              {paymentsQuery.data?.items.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell>{new Date(payment.paidAt).toLocaleDateString()}</TableCell>
                  <TableCell>{payment.family?.registrationCode ?? "—"}</TableCell>
                  <TableCell>{payment.collectionType?.name ?? "—"}</TableCell>
                  <TableCell className="font-medium">{formatCurrency(payment.amount)}</TableCell>
                  <TableCell>{payment.paymentMethod}</TableCell>
                  <TableCell>{payment.receipt?.receiptNumber ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant={statusBadgeVariant(payment.status)}>{payment.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {payment.receipt && (
                        <Button variant="outline" size="sm" onClick={() => setReceiptTarget(payment)}>
                          View receipt
                        </Button>
                      )}
                      {payment.status === "COMPLETED" && canEditPayments && (
                        <Button variant="outline" size="sm" onClick={() => setEditTarget(payment)}>
                          Edit
                        </Button>
                      )}
                      {payment.status === "COMPLETED" && (
                        <Button variant="outline" size="sm" onClick={() => setCancelTarget(payment)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {paymentsQuery.data && paymentsQuery.data.total > PAGE_SIZE && (
            <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <RecordPaymentDialog open={recordOpen} onOpenChange={setRecordOpen} />
      <ManageTypesDialog open={typesOpen} onOpenChange={setTypesOpen} canManage={canManageTypes} />
      <CancelPaymentDialog
        payment={cancelTarget}
        onOpenChange={(open) => !open && setCancelTarget(null)}
      />
      {canEditPayments && (
        <EditPaymentDialog payment={editTarget} onOpenChange={(open) => !open && setEditTarget(null)} />
      )}
      <ReceiptDialog payment={receiptTarget} onOpenChange={(open) => !open && setReceiptTarget(null)} />
    </div>
  );
}

function RecordPaymentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const collectionTypesQuery = useCollectionTypes();
  const createPayment = useCreateCollectionPayment();

  const [familySearch, setFamilySearch] = useState("");
  const [selectedFamily, setSelectedFamily] = useState<FamilySummary | null>(null);
  const familyResults = useFamilies({ search: familySearch || undefined, pageSize: 5 });

  const form = useForm<PaymentFormValues>({
    resolver: asResolver<PaymentFormValues>(zodResolver(collectionPaymentSchema)),
    defaultValues: {
      collectionTypeId: "",
      familyId: undefined,
      amount: 0,
      paymentMethod: "CASH",
      notes: "",
    },
  });

  function resetAll() {
    form.reset({
      collectionTypeId: "",
      familyId: undefined,
      amount: 0,
      paymentMethod: "CASH",
      notes: "",
    });
    setSelectedFamily(null);
    setFamilySearch("");
  }

  function onSubmit(values: PaymentFormValues) {
    createPayment.mutate(values, {
      onSuccess: (payment) => {
        toast.success(
          payment.receipt?.receiptNumber
            ? `Payment recorded — receipt ${payment.receipt.receiptNumber}`
            : "Payment recorded",
        );
        onOpenChange(false);
        resetAll();
      },
      onError: (err) => toast.error(errorMessage(err, "Failed to record payment")),
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) resetAll();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record a payment</DialogTitle>
          <DialogDescription>Log a donation or subscription payment and issue its receipt.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="collectionTypeId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Collection type</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a collection type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {collectionTypesQuery.data
                        ?.filter((type) => type.isActive)
                        .map((type) => (
                          <SelectItem key={type.id} value={type.id}>
                            {type.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-1.5">
              <Label>Family (optional)</Label>
              {selectedFamily ? (
                <div className="flex items-center justify-between rounded-md border border-input bg-muted/40 px-3 py-2 text-sm">
                  <div>
                    <span className="font-medium">{selectedFamily.registrationCode}</span>
                    {selectedFamily.headName && (
                      <span className="text-muted-foreground"> — {selectedFamily.headName}</span>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedFamily(null);
                      form.setValue("familyId", undefined);
                    }}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Input
                    placeholder="Search by registration code or head's name…"
                    value={familySearch}
                    onChange={(e) => setFamilySearch(e.target.value)}
                  />
                  {familySearch.trim().length > 0 && (
                    <div className="absolute z-10 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-border bg-popover shadow-md">
                      {familyResults.isLoading && (
                        <div className="p-2 text-sm text-muted-foreground">Searching…</div>
                      )}
                      {!familyResults.isLoading && familyResults.data?.items.length === 0 && (
                        <div className="p-2 text-sm text-muted-foreground">No matching families.</div>
                      )}
                      {familyResults.data?.items.map((fam) => (
                        <button
                          key={fam.id}
                          type="button"
                          className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-accent"
                          onClick={() => {
                            setSelectedFamily(fam);
                            form.setValue("familyId", fam.id);
                            setFamilySearch("");
                          }}
                        >
                          <span className="font-medium">{fam.registrationCode}</span>
                          <span className="text-xs text-muted-foreground">
                            {fam.headName ?? "No head recorded"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount (LKR)</FormLabel>
                    <FormControl>
                      <Input type="number" min={0} step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Payment method</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {PAYMENT_METHODS.map((method) => (
                          <SelectItem key={method} value={method}>
                            {method}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (optional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createPayment.isPending}>
                {createPayment.isPending ? "Recording…" : "Record payment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ManageTypesDialog({
  open,
  onOpenChange,
  canManage,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage: boolean;
}) {
  const collectionTypesQuery = useCollectionTypes();
  const createType = useCreateCollectionType();

  const form = useForm<CollectionTypeFormValues>({
    resolver: asResolver<CollectionTypeFormValues>(zodResolver(collectionTypeSchema)),
    defaultValues: { name: "", code: "", description: "" },
  });

  function onSubmit(values: CollectionTypeFormValues) {
    createType.mutate({ ...values, isActive: true }, {
      onSuccess: () => {
        toast.success(`Collection type "${values.name}" created`);
        form.reset({ name: "", code: "", description: "" });
      },
      onError: (err) => toast.error(errorMessage(err, "Failed to create collection type")),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Collection types</DialogTitle>
          <DialogDescription>
            The categories payments are recorded against (e.g. Zakat, Sadaqah, Monthly subscription).
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-56 space-y-2 overflow-y-auto">
          {collectionTypesQuery.isLoading &&
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
          {!collectionTypesQuery.isLoading && collectionTypesQuery.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">No collection types configured yet.</p>
          )}
          {collectionTypesQuery.data?.map((type) => (
            <div
              key={type.id}
              className="flex items-center justify-between rounded-md border border-border p-3 text-sm"
            >
              <div>
                <p className="font-medium">
                  {type.name} <span className="text-muted-foreground">({type.code})</span>
                </p>
                {type.description && <p className="text-muted-foreground">{type.description}</p>}
              </div>
              <Badge variant={type.isActive ? "success" : "secondary"}>
                {type.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          ))}
        </div>

        {canManage ? (
          <>
            <Separator />
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. Zakat" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="code"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Code</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. ZAKAT"
                            {...field}
                            onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (optional)</FormLabel>
                      <FormControl>
                        <Textarea rows={2} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex justify-end">
                  <Button type="submit" disabled={createType.isPending}>
                    {createType.isPending ? "Adding…" : "Add collection type"}
                  </Button>
                </div>
              </form>
            </Form>
          </>
        ) : (
          <p className="text-xs text-muted-foreground">
            Only mosque admins can add new collection types.
          </p>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CancelPaymentDialog({
  payment,
  onOpenChange,
}: {
  payment: CollectionPayment | null;
  onOpenChange: (open: boolean) => void;
}) {
  const cancelPayment = useCancelCollectionPayment();
  const form = useForm<CancelFormValues>({
    resolver: asResolver<CancelFormValues>(zodResolver(cancelCollectionPaymentSchema)),
    defaultValues: { reason: "" },
  });

  function onSubmit(values: CancelFormValues) {
    if (!payment) return;
    cancelPayment.mutate(
      { id: payment.id, reason: values.reason },
      {
        onSuccess: () => {
          toast.success("Payment cancelled");
          form.reset({ reason: "" });
          onOpenChange(false);
        },
        onError: (err) => toast.error(errorMessage(err, "Failed to cancel payment")),
      },
    );
  }

  return (
    <Dialog
      open={!!payment}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) form.reset({ reason: "" });
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel payment</DialogTitle>
          <DialogDescription>
            This marks the payment as cancelled and reverses any ledger posting made for it. This
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="Why is this payment being cancelled?" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Never mind
              </Button>
              <Button type="submit" variant="destructive" disabled={cancelPayment.isPending}>
                {cancelPayment.isPending ? "Cancelling…" : "Cancel payment"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function ReceiptDialog({
  payment,
  onOpenChange,
}: {
  payment: CollectionPayment | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={!!payment} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Receipt {payment?.receipt?.receiptNumber}</DialogTitle>
          <DialogDescription>
            {payment && `Issued ${new Date(payment.receipt?.issuedAt ?? payment.paidAt).toLocaleString()}`}
          </DialogDescription>
        </DialogHeader>
        {payment && (
          <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Collection type</span>
              <span className="font-medium">{payment.collectionType?.name ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Family</span>
              <span className="font-medium">{payment.family?.registrationCode ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Payment method</span>
              <span className="font-medium">{payment.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date</span>
              <span className="font-medium">{new Date(payment.paidAt).toLocaleDateString()}</span>
            </div>
            {payment.notes && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Notes</span>
                <span className="text-right font-medium">{payment.notes}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-base">
              <span className="font-semibold">Amount</span>
              <span className="font-semibold">{formatCurrency(payment.amount)}</span>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
