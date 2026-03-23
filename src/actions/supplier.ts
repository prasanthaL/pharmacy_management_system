"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

export async function getSuppliers(search?: string) {
  const tenantId = await getTenantId();
  return db.supplier.findMany({
    where: {
      tenantId,
      ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
  });
}

export async function createSupplier(formData: FormData) {
  const tenantId = await getTenantId();
  const name = (formData.get("name") as string)?.trim().toUpperCase();
  const contactPerson = (formData.get("contactPerson") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const creditLimit = parseFloat(formData.get("creditLimit") as string) || 0;

  if (!name) return { error: "Supplier name is required" };

  try {
    await db.supplier.create({
      data: { name, contactPerson, phone, email, address, creditLimit, tenantId },
    });
    revalidatePath("/inventory/supplier");
    return { success: true };
  } catch {
    return { error: "Supplier already exists or could not be created" };
  }
}

export async function updateSupplier(id: string, formData: FormData) {
  const tenantId = await getTenantId();
  const name = (formData.get("name") as string)?.trim().toUpperCase();
  const contactPerson = (formData.get("contactPerson") as string)?.trim();
  const phone = (formData.get("phone") as string)?.trim();
  const email = (formData.get("email") as string)?.trim();
  const address = (formData.get("address") as string)?.trim();
  const creditLimit = parseFloat(formData.get("creditLimit") as string) || 0;

  if (!name) return { error: "Supplier name is required" };

  try {
    await db.supplier.updateMany({
      where: { id, tenantId },
      data: { name, contactPerson, phone, email, address, creditLimit },
    });
    revalidatePath("/inventory/supplier");
    return { success: true };
  } catch {
    return { error: "Could not update supplier" };
  }
}

export async function deleteSupplier(id: string) {
  const tenantId = await getTenantId();
  try {
    await db.supplier.deleteMany({ where: { id, tenantId } });
    revalidatePath("/inventory/supplier");
    return { success: true };
  } catch {
    return { error: "Cannot delete supplier (stock may be linked)" };
  }
}
