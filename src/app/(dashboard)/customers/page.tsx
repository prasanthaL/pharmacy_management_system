import { getCustomers } from "@/actions/customer";
import CustomerClient from "@/components/CustomerClient";

export default async function CustomersPage() {
  const customers = await getCustomers();

  return <CustomerClient initialCustomers={customers as any} />;
}
