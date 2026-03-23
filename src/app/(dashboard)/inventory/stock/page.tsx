import { getStocks, getStockStats } from "@/actions/stock";
import { getItems } from "@/actions/item";
import { getSuppliers } from "@/actions/supplier";
import StockClient from "@/components/StockClient";

export default async function StockPage() {
  const [stocks, items, suppliers, stats] = await Promise.all([
    getStocks(),
    getItems(),
    getSuppliers(),
    getStockStats(),
  ]);
  return (
    <StockClient
      initialStocks={stocks as any}
      items={items}
      suppliers={suppliers}
      stats={stats}
    />
  );
}
