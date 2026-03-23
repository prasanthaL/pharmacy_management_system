import { getSession } from "./auth";
import { redirect } from "next/navigation";

export async function getTenantId(): Promise<string> {
  const session = await getSession();
  if (!session?.tenantId) redirect("/login");
  return session.tenantId;
}

export async function requireAuth() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}
