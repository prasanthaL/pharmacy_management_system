"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

export async function getCategories(search?: string) {
  const tenantId = await getTenantId();
  return db.category.findMany({
    where: {
      tenantId,
      ...(search ? { name: { contains: search, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
  });
}

export async function createCategory(formData: FormData) {
  const name = (formData.get("name") as string)?.trim().toUpperCase();
  const tenantId = await getTenantId();

  if (!name) return { error: "Category name is required" };

  try {
    await db.category.create({ data: { name, tenantId } });
    revalidatePath("/inventory/category");
    return { success: true };
  } catch {
    return { error: "Category already exists or could not be created" };
  }
}

export async function updateCategory(id: string, formData: FormData) {
  const name = (formData.get("name") as string)?.trim().toUpperCase();
  const tenantId = await getTenantId();

  if (!name) return { error: "Category name is required" };

  try {
    await db.category.updateMany({
      where: { id, tenantId },
      data: { name },
    });
    revalidatePath("/inventory/category");
    return { success: true };
  } catch {
    return { error: "Could not update category" };
  }
}

export async function deleteCategory(id: string) {
  const tenantId = await getTenantId();
  try {
    await db.category.deleteMany({ where: { id, tenantId } });
    revalidatePath("/inventory/category");
    return { success: true };
  } catch {
    return { error: "Cannot delete category (items may be linked)" };
  }
}
