"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

type SaleItemInput = {
  itemId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  stockId?: string;
};

export async function createSale(
  items: SaleItemInput[],
  customerId: string | null,
  discount: number,
  paidAmount: number,
  notes: string,
  dueDate?: string
) {
  const tenantId = await getTenantId();

  const totalAmount = items.reduce((s, i) => s + i.total, 0);
  const netAmount = totalAmount - discount;
  const status =
    paidAmount >= netAmount ? "PAID" : paidAmount > 0 ? "PARTIAL" : "CREDIT";

  try {
    const invoiceNo = await db.$transaction(async (tx) => {
      // 1. Generate Invoice Number inside transaction
      const count = await tx.sale.count({ where: { tenantId } });
      const currentInvoiceNo = `INV-${String(count + 1).padStart(5, "0")}`;
      const dueAmount = netAmount - paidAmount;

      // 2. Create Sale
      await tx.sale.create({
        data: {
          invoiceNo: currentInvoiceNo,
          totalAmount,
          discount,
          netAmount,
          paidAmount,
          dueAmount: Math.max(0, dueAmount),
          dueDate: dueDate ? new Date(dueDate) : null,
          status: status as any,
          notes,
          tenantId,
          customerId: customerId || undefined,
          saleItems: {
            create: items.map((i) => ({
              itemId: i.itemId,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              total: i.total,
            })),
          },
        },
      });

      // 3. Deduct Stock (FEFO but prefer selected batch)
      for (const saleItem of items) {
        let remainingToDeduct = saleItem.quantity;

        const stocks = await tx.stock.findMany({
          where: { itemId: saleItem.itemId, tenantId, quantity: { gt: 0 } },
          orderBy: [
            { expireDate: "asc" }, // Expiry date first
            { createdAt: "asc" }   // Then purchase date
          ],
        });

        // Reorder to put the selected stockId first if it exists
        if (saleItem.stockId) {
            const selectedIdx = stocks.findIndex(s => s.id === saleItem.stockId);
            if (selectedIdx > -1) {
                const [selected] = stocks.splice(selectedIdx, 1);
                stocks.unshift(selected);
            }
        }

        console.log(`[DEDUCT] ItemID: ${saleItem.itemId}, Need: ${remainingToDeduct}, Found ${stocks.length} batches`);

        for (const stock of stocks) {
          if (remainingToDeduct <= 0) break;
          const amountToTake = Math.min(stock.quantity, remainingToDeduct);

          console.log(`[BATCH] ID: ${stock.id}, Current: ${stock.quantity}, Taking: ${amountToTake}`);
          await tx.stock.update({
            where: { id: stock.id },
            data: { quantity: { decrement: amountToTake } }
          });

          remainingToDeduct -= amountToTake;
        }

        if (remainingToDeduct > 0) {
          console.error(`[ERROR] Insufficient stock for ItemID: ${saleItem.itemId}. Remaining: ${remainingToDeduct}`);
          throw new Error(`Insufficient stock for one or more items.`);
        }
      }

      return currentInvoiceNo;
    });

    revalidatePath("/inventory/stock");
    revalidatePath("/sales");
    revalidatePath("/dashboard");
    return { success: true, invoiceNo };
  } catch (e) {
    console.error(e);
    return { error: "Could not complete sale. Please check your inventory levels." };
  }
}

export async function getSales(search?: string) {
  const tenantId = await getTenantId();
  return db.sale.findMany({
    where: {
      tenantId,
      ...(search
        ? { invoiceNo: { contains: search, mode: "insensitive" } }
        : {}),
    },
    include: { customer: true, saleItems: { include: { item: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getSalesReport({
  dateFrom,
  dateTo,
  paymentType,
}: {
  dateFrom: string;
  dateTo: string;
  paymentType?: string;
}) {
  const tenantId = await getTenantId();
  const from = new Date(dateFrom);
  from.setHours(0, 0, 0, 0);
  const to = new Date(dateTo);
  to.setHours(23, 59, 59, 999);

  const where: Record<string, unknown> = {
    tenantId,
    createdAt: { gte: from, lte: to },
  };

  if (paymentType && paymentType !== "ALL") {
    // Map payment type filter to sale status
    if (paymentType === "CASH") where.status = "PAID";
    else if (paymentType === "CREDIT") where.status = "CREDIT";
    else if (paymentType === "PARTIAL") where.status = "PARTIAL";
  }

  const sales = await db.sale.findMany({
    where: where as any,
    include: { customer: true, saleItems: { include: { item: true } } },
    orderBy: { createdAt: "desc" },
  });

  const totalSales = sales.reduce((s: number, sale: { netAmount: number }) => s + sale.netAmount, 0);

  return { sales, totalSales };
}

export async function getPendingSalesPayments() {
  const tenantId = await getTenantId();
  return db.sale.findMany({
    where: { tenantId, status: { in: ["CREDIT", "PARTIAL"] } },
    include: { customer: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDashboardStats() {
  const tenantId = await getTenantId();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [todaySales, todayCount, expiringItems] = await Promise.all([
    db.sale.aggregate({
      where: { tenantId, createdAt: { gte: today, lt: tomorrow } },
      _sum: { netAmount: true },
    }),
    db.sale.count({
      where: { tenantId, createdAt: { gte: today, lt: tomorrow } },
    }),
    db.stock.count({
      where: {
        tenantId,
        expireDate: {
          gte: today,
          lte: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000),
        },
      },
    }),
  ]);

  // Detailed alerts for bottom panels
  const lowStockDetails = await db.item.findMany({
    where: { tenantId },
    include: { stocks: { where: { tenantId } } },
  });

  const lowStockItemsFull = lowStockDetails
    .map((item) => ({
      id: item.id,
      name: item.name,
      minStock: item.minStock,
      currentStock: item.stocks.reduce((s, st) => s + st.quantity, 0),
      barcode: item.stocks[0]?.barcode || "N/A",
    }))
    .filter((item) => item.currentStock <= item.minStock)
    .slice(0, 5); // Just top 5 for dashboard

  const expiringSoonDetails = await db.stock.findMany({
    where: {
      tenantId,
      expireDate: {
        gte: today,
        lte: new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
    },
    include: { item: true },
    orderBy: { expireDate: "asc" },
    take: 5,
  });

  const expiringSoonItemsFull = expiringSoonDetails.map((st) => {
    const diff = Math.ceil((new Date(st.expireDate!).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return {
      id: st.id,
      name: st.item?.name || "Unknown",
      barcode: st.barcode || "N/A",
      daysLeft: diff,
      expireDate: st.expireDate!.toISOString().split("T")[0],
    };
  });

  // Daily sales for last 7 days
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const dailySales = await Promise.all(
    last7Days.map(async (day) => {
      const nextDay = new Date(day);
      nextDay.setDate(nextDay.getDate() + 1);
      const agg = await db.sale.aggregate({
        where: { tenantId, createdAt: { gte: day, lt: nextDay } },
        _sum: { netAmount: true },
      });
      return {
        date: day.toLocaleDateString("en-US", { weekday: "short" }),
        amount: agg._sum.netAmount || 0,
      };
    })
  );

  return {
    todaySales: todaySales._sum.netAmount || 0,
    todayCount,
    lowStockItems: lowStockItemsFull.length,
    expiringItems: expiringSoonItemsFull.length,
    dailySales,
    lowStockAlerts: lowStockItemsFull,
    expiringAlerts: expiringSoonItemsFull,
  };
}
