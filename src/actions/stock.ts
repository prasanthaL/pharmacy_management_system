"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

export async function getStocks(search?: string) {
  const tenantId = await getTenantId();
  return db.stock.findMany({
    where: {
      tenantId,
      ...(search
        ? {
            OR: [
              { item: { name: { contains: search, mode: "insensitive" } } },
              { barcode: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { item: { include: { category: true } }, supplier: true },
    orderBy: { createdAt: "desc" },
  });
}

export async function createStock(formData: FormData) {
  const tenantId = await getTenantId();
  const itemId = formData.get("itemId") as string;
  const supplierId = (formData.get("supplierId") as string) || null;
  const barcode = (formData.get("barcode") as string)?.trim();
  const productCode = (formData.get("productCode") as string)?.trim();
  const boxes = parseInt(formData.get("boxes") as string) || 0;
  const strips = parseInt(formData.get("strips") as string) || 0;
  const tablets = parseInt(formData.get("tablets") as string) || 0;
  const purchaseDate = formData.get("purchaseDate") as string;
  const expireDate = formData.get("expireDate") as string;
  const creditSale = formData.get("creditSale") === "true";
  const dueDate = formData.get("dueDate") as string;
  const dueAmount = parseFloat(formData.get("dueAmount") as string) || 0;

  if (!itemId) return { error: "Item is required" };
  
  // Verify item belongs to tenant
  const item = await db.item.findFirst({ where: { id: itemId, tenantId } });
  if (!item) return { error: "Invalid item" };

  const totalQuantity = (boxes * item.unitsPerBox) + (strips * item.unitsPerStrip) + tablets;
  if (totalQuantity <= 0) return { error: "Valid quantity is required" };

  try {
    await db.stock.create({
      data: {
        itemId,
        supplierId: supplierId || undefined,
        barcode: barcode || undefined,
        productCode: productCode || undefined,
        quantity: totalQuantity,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        expireDate: expireDate ? new Date(expireDate) : undefined,
        creditSale,
        dueDate: dueDate ? new Date(dueDate) : null,
        dueAmount: creditSale ? (dueAmount || totalQuantity * (item.purchasePrice || 0)) : 0,
        tenantId,
      },
    });
    revalidatePath("/inventory/stock");
    return { success: true };
  } catch {
    return { error: "Could not add stock" };
  }
}

export async function updateStock(id: string, formData: FormData) {
  const tenantId = await getTenantId();
  const boxes = parseInt(formData.get("boxes") as string) || 0;
  const strips = parseInt(formData.get("strips") as string) || 0;
  const tablets = parseInt(formData.get("tablets") as string) || 0;

  // We need item units to calculate total
  const stock = await db.stock.findFirst({ where: { id, tenantId }, include: { item: true } });
  if (!stock || !stock.item) return { error: "Stock record not found" };

  const totalQuantity = (boxes * stock.item.unitsPerBox) + (strips * stock.item.unitsPerStrip) + tablets;

  const expireDate = formData.get("expireDate") as string;
  const barcode = (formData.get("barcode") as string)?.trim();
  const productCode = (formData.get("productCode") as string)?.trim();
  const creditSale = formData.get("creditSale") === "true";
  const dueDate = formData.get("dueDate") as string;
  const dueAmount = parseFloat(formData.get("dueAmount") as string) || 0;

  try {
    await db.stock.updateMany({
      where: { id, tenantId },
      data: {
        quantity: totalQuantity,
        barcode: barcode || undefined,
        productCode: productCode || undefined,
        expireDate: expireDate ? new Date(expireDate) : undefined,
        creditSale,
        dueDate: dueDate ? new Date(dueDate) : null,
        dueAmount: creditSale ? (dueAmount || totalQuantity * (stock.item.purchasePrice || 0)) : 0,
      },
    });
    revalidatePath("/inventory/stock");
    return { success: true };
  } catch {
    return { error: "Could not update stock" };
  }
}

export async function deleteStock(id: string) {
  const tenantId = await getTenantId();
  try {
    await db.stock.deleteMany({ where: { id, tenantId } });
    revalidatePath("/inventory/stock");
    return { success: true };
  } catch {
    return { error: "Cannot delete stock entry" };
  }
}

export async function getStockStats() {
  const tenantId = await getTenantId();
  const stocks = await db.stock.findMany({
    where: { tenantId },
    include: { item: true },
  });

  const totalItems = await db.item.count({ where: { tenantId } });
  const lowStockThreshold = 10;
  
  const stats = {
    totalValue: stocks.reduce((sum, s) => sum + (s.quantity * (s.item?.purchasePrice || 0)), 0),
    totalCount: stocks.reduce((sum, s) => sum + s.quantity, 0),
    uniqueProducts: totalItems,
    expiringSoon: stocks.filter(s => s.expireDate && new Date(s.expireDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)).length,
  };

  return stats;
}
