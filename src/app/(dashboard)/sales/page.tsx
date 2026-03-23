import { getSales } from "@/actions/sales";
import SalesHistoryClient from "@/components/SalesHistoryClient";

export default async function SalesPage() {
  const sales = await getSales();

  return (
    <SalesHistoryClient initialSales={sales as any} />
  );
}
