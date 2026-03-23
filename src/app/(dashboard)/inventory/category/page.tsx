import { getCategories } from "@/actions/category";
import CategoryClient from "@/components/CategoryClient";

export default async function CategoryPage() {
  const categories = await getCategories();
  return <CategoryClient initialCategories={categories} />;
}
