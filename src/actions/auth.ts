"use server";

import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import { createSession, deleteSession } from "@/lib/auth";
import { redirect } from "next/navigation";

export async function registerAction(formData: FormData) {
  const pharmacyName = formData.get("pharmacyName") as string;
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!pharmacyName || !email || !password || !name) {
    return { error: "All fields are required" };
  }

  // Create slug from pharmacy name
  const slug = pharmacyName.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") + "-" + Date.now();

  try {
    // Check if email already exists globally
    const existingUser = await db.user.findFirst({ where: { email } });
    if (existingUser) return { error: "Email already registered" };

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create tenant and admin user
    const tenant = await db.tenant.create({
      data: {
        name: pharmacyName,
        slug,
        users: {
          create: {
            email,
            password: hashedPassword,
            name,
            role: "ADMIN",
          },
        },
      },
      include: { users: true },
    });

    const user = tenant.users[0];

    await createSession({
      userId: user.id,
      tenantId: tenant.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (e) {
    console.error(e);
    return { error: "Registration failed. Please try again." };
  }

  redirect("/dashboard");
}

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) return { error: "Email and password are required" };

  try {
    const user = await db.user.findFirst({
      where: { email },
      include: { tenant: true },
    });

    if (!user) return { error: "Invalid email or password" };

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return { error: "Invalid email or password" };

    await createSession({
      userId: user.id,
      tenantId: user.tenantId,
      email: user.email,
      name: user.name,
      role: user.role,
    });
  } catch (e) {
    console.error(e);
    return { error: "Login failed. Please try again." };
  }

  redirect("/dashboard");
}

export async function logoutAction() {
  await deleteSession();
  redirect("/login");
}
