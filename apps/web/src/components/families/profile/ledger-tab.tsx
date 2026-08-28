import { useCollectionPaymentsByFamily } from "@/hooks/use-collection-payments";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(
    value,
  );
}

export function LedgerTab({ familyId }: { familyId: string }) {
  const { data, isLoading } = useCollectionPaymentsByFamily(familyId);

  if (isLoading) return <Skeleton className="h-40 w-full" />;

  if (!data || data.items.length === 0) {
    return <p className="text-sm text-muted-foreground">No collection payments recorded for this family.</p>;
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Method</TableHead>
          <TableHead>Receipt</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.items.map((payment) => (
          <TableRow key={payment.id}>
            <TableCell>{new Date(payment.paidAt).toLocaleDateString()}</TableCell>
            <TableCell>{payment.collectionType?.name ?? "—"}</TableCell>
            <TableCell>{formatCurrency(payment.amount)}</TableCell>
            <TableCell>{payment.paymentMethod}</TableCell>
            <TableCell>{payment.receipt?.receiptNumber ?? "—"}</TableCell>
            <TableCell>
              <Badge
                variant={
                  payment.status === "COMPLETED"
                    ? "success"
                    : payment.status === "CANCELLED"
                      ? "destructive"
                      : "secondary"
                }
              >
                {payment.status}
              </Badge>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
