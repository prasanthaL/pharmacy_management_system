"use server";

import { db } from "@/lib/db";
import { getTenantId } from "@/lib/tenant";
import { revalidatePath } from "next/cache";

export async function getCustomers(search?: string) {
  const tenantId = await getTenantId();
  return db.customer.findMany({
    where: {
      tenantId,
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" } },
              { phone: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { _count: { select: { sales: true } } },
    orderBy: { name: "asc" },
  });
}

export async function createCustomer(formData: FormData) {
  const tenantId = await getTenantId();
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;
  const address = formData.get("address") as string;

  if (!name) return { error: "Name is required" };

  try {
    const customer = await db.customer.create({
      data: {
        name,
        phone: phone || undefined,
        email: email || undefined,
        address: address || undefined,
        tenantId,
      },
    });
    revalidatePath("/customers");
    return { success: true, customer };
  } catch (e) {
    return { error: "Could not create customer" };
  }
}

export async function updateCustomer(id: string, formData: FormData) {
  const tenantId = await getTenantId();
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;
  const address = formData.get("address") as string;

  if (!name) return { error: "Name is required" };

  try {
    await db.customer.updateMany({
      where: { id, tenantId },
      data: {
        name,
        phone: phone || undefined,
        email: email || undefined,
        address: address || undefined,
      },
    });
    revalidatePath("/customers");
    return { success: true };
  } catch (e) {
    return { error: "Could not update customer" };
  }
}

export async function deleteCustomer(id: string) {
  const tenantId = await getTenantId();
  try {
    await db.customer.deleteMany({ where: { id, tenantId } });
    revalidatePath("/customers");
    return { success: true };
  } catch (e) {
    return { error: "Could not delete customer" };
  }
}
