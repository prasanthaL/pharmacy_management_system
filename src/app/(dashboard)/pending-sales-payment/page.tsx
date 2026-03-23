import { getPendingSalesPayments } from "@/actions/sales";
import PendingPaymentsClient from "@/components/PendingPaymentsClient";

export default async function PendingSalesPaymentPage() {
  const payments = await getPendingSalesPayments();

  return (
    <PendingPaymentsClient
      payments={payments.map((p: { id: string; customer: { name: string } | null; createdAt: Date; netAmount: number; paidAmount: number; status: string; invoiceNo: string }) => ({
        id: p.id,
        customer: p.customer?.name || "Walk-in",
        saleDate: p.createdAt.toISOString(),
        dueAmount: p.netAmount - p.paidAmount,
        status: p.status,
        invoiceNo: p.invoiceNo,
      }))}
    />
  );
}
