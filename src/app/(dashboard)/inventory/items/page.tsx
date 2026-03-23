import { getItems } from "@/actions/item";
import { getCategories } from "@/actions/category";
import ItemsClient from "@/components/ItemsClient";

export default async function ItemsPage() {
  const [items, categories] = await Promise.all([getItems(), getCategories()]);
  return <ItemsClient initialItems={items} categories={categories} />;
}
