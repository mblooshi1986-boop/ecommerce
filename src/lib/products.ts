// Shop catalog, read from the Supabase `products` table. Prices are in AED.
// Edit products in the Supabase dashboard (or with a migration), not here.
import { supabase } from "@/lib/supabase";

export const CATEGORIES = [
  { id: "sessions", label: "Sessions" },
  { id: "drinks", label: "Drinks" },
  { id: "clothing", label: "Clothing" },
  { id: "equipment", label: "Equipment" },
] as const;

export type Category = (typeof CATEGORIES)[number]["id"];

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
};

type ProductRow = {
  id: string;
  name: string;
  description: string;
  price: number | string;
  category: Category;
};

export async function fetchProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from("products")
    .select("id, name, description, price, category");
  if (error) throw error;

  const rank = (category: Category) =>
    CATEGORIES.findIndex((c) => c.id === category);

  return ((data ?? []) as ProductRow[])
    .map((p) => ({ ...p, price: Number(p.price) }))
    .sort(
      (a, b) =>
        rank(a.category) - rank(b.category) || a.price - b.price,
    );
}

const currency = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
});

export function formatPrice(amount: number) {
  return currency.format(amount);
}
