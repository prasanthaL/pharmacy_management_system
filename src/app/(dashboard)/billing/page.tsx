import { getTenantId } from "@/lib/tenant";
import { db } from "@/lib/db";
import BillingClient from "@/components/BillingClient";

export default async function BillingPage() {
  const tenantId = await getTenantId();

  const [items, customers] = await Promise.all([
    db.item.findMany({
      where: { tenantId },
      include: {
        stocks: {
          where: { tenantId },
          orderBy: { expireDate: "asc" },
        },
      },
      orderBy: { name: "asc" },
    }),
    db.customer.findMany({
      where: { tenantId },
      orderBy: { name: "asc" },
    }),
  ]);

  // Build lookup: barcode/itemCode -> item (now reflecting SPECIFIC batch quantity)
  const stockItems = items.flatMap((item: any) =>
    item.stocks.map((stock: any) => ({
      itemId: item.id,
      name: item.name,
      brand: item.brand || "",
      unitPrice: item.unitPrice,
      barcode: stock.barcode || "",
      productCode: stock.productCode || "",
      availableQty: stock.quantity, // Specific batch quantity
      unitsPerBox: item.unitsPerBox,
      unitsPerStrip: item.unitsPerStrip,
      stockId: stock.id,
      itemType: item.itemType || "TABLET",
    }))
  );

  return (
    <BillingClient
      stockItems={stockItems}
      customers={customers.map((c: any) => ({ id: c.id, name: c.name, phone: c.phone || "" }))}
    />
  );
}
