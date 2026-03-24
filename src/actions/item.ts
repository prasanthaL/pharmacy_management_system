"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

export async function getItems(search?: string) {
  const tenantId = await getTenantId();
  return db.item.findMany({
    where: {
      tenantId,
      ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    },
    include: { category: true },
    orderBy: { name: "asc" },
  });
}

export async function createItem(formData: FormData) {
  const tenantId = await getTenantId();
  const name = (formData.get("name") as string)?.trim();
  const brand = (formData.get("brand") as string)?.trim();
  const dosage = (formData.get("dosage") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const purchasePrice = parseFloat(formData.get("purchasePrice") as string) || 0;
  const unitPrice = parseFloat(formData.get("unitPrice") as string) || 0;
  const unitsPerBox = parseInt(formData.get("unitsPerBox") as string) || 1;
  const unitsPerStrip = parseInt(formData.get("unitsPerStrip") as string) || 1;
  const minStock = parseInt(formData.get("minStock") as string) || 10;
  const itemType = (formData.get("itemType") as string) || "TABLET";
  const categoryId = formData.get("categoryId") as string;

  if (!name || !categoryId) return { error: "Name and category are required" };

  // Verify category belongs to tenant
  const category = await db.category.findFirst({ where: { id: categoryId, tenantId } });
  if (!category) return { error: "Invalid category" };

  try {
    await db.item.create({
      data: { name, brand, dosage, description, purchasePrice, unitPrice, unitsPerBox, unitsPerStrip, minStock, itemType, categoryId, tenantId },
    });
    revalidatePath("/inventory/items");
    return { success: true };
  } catch {
    return { error: "Could not create item" };
  }
}

export async function updateItem(id: string, formData: FormData) {
  const tenantId = await getTenantId();
  const name = (formData.get("name") as string)?.trim();
  const brand = (formData.get("brand") as string)?.trim();
  const dosage = (formData.get("dosage") as string)?.trim();
  const description = (formData.get("description") as string)?.trim();
  const purchasePrice = parseFloat(formData.get("purchasePrice") as string) || 0;
  const unitPrice = parseFloat(formData.get("unitPrice") as string) || 0;
  const unitsPerBox = parseInt(formData.get("unitsPerBox") as string) || 1;
  const unitsPerStrip = parseInt(formData.get("unitsPerStrip") as string) || 1;
  const minStock = parseInt(formData.get("minStock") as string) || 10;
  const itemType = (formData.get("itemType") as string) || "TABLET";
  const categoryId = formData.get("categoryId") as string;

  if (!name || !categoryId) return { error: "Name and category are required" };

  try {
    await db.item.updateMany({
      where: { id, tenantId },
      data: { name, brand, dosage, description, purchasePrice, unitPrice, unitsPerBox, unitsPerStrip, minStock, itemType, categoryId },
    });
    revalidatePath("/inventory/items");
    return { success: true };
  } catch {
    return { error: "Could not update item" };
  }
}

export async function deleteItem(id: string) {
  const tenantId = await getTenantId();
  try {
    await db.item.deleteMany({ where: { id, tenantId } });
    revalidatePath("/inventory/items");
    return { success: true };
  } catch {
    return { error: "Cannot delete item (stock/sales may be linked)" };
  }
}
