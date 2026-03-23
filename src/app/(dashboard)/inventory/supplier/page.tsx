import { getSuppliers } from "@/actions/supplier";
import SupplierClient from "@/components/SupplierClient";

export default async function SupplierPage() {
  const suppliers = await getSuppliers();
  return <SupplierClient initialSuppliers={suppliers} />;
}
