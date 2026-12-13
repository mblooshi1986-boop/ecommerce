"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  CATEGORIES,
  Category,
  Product,
  fetchProducts,
  formatPrice,
} from "@/lib/products";
import {
  CartItem,
  parseCart,
  readCart,
  subscribeCart,
  writeCart,
} from "@/lib/cartStorage";

export default function Shop() {
  // Null until the browser has read localStorage (avoids a server mismatch).
  const raw = useSyncExternalStore(subscribeCart, readCart, () => null);
  const cart = useMemo(() => parseCart(raw), [raw]);
  const [filter, setFilter] = useState<Category | "all">("all");
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoaded, setProductsLoaded] = useState(false);
  const [productsError, setProductsError] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts()
      .then((list) => setProducts(list))
      .catch((e: unknown) =>
        setProductsError(
          e instanceof Error ? e.message : "Could not load products.",
        ),
      )
      .finally(() => setProductsLoaded(true));
  }, []);

  const productById = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products],
  );

  // Cart lines with the full product; drops any id no longer in the catalog.
  const lines = cart.flatMap((item) => {
    const product = productById.get(item.productId);
    return product ? [{ product, quantity: item.quantity }] : [];
  });
  const total = lines.reduce(
    (sum, line) => sum + line.product.price * line.quantity,
    0,
  );
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);

  const visible =
    filter === "all"
      ? products
      : products.filter((p) => p.category === filter);

  function addToCart(productId: string) {
    setOrderPlaced(false);
    const exists = cart.some((item) => item.productId === productId);
    const next: CartItem[] = exists
      ? cart.map((item) =>
          item.productId === productId
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      : [...cart, { productId, quantity: 1 }];
    writeCart(next);
  }

  function setQuantity(productId: string, quantity: number) {
    writeCart(
      quantity <= 0
        ? cart.filter((item) => item.productId !== productId)
        : cart.map((item) =>
            item.productId === productId ? { ...item, quantity } : item,
          ),
    );
  }

  // Demo checkout: no payment is taken and nothing is sent anywhere.
  function placeOrder() {
    writeCart([]);
    setOrderPlaced(true);
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Shop
      </h1>
      <p className="mt-1 text-sm text-zinc-500">
        Sessions, drinks, clothing and equipment. Prices in AED.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <div className="flex flex-wrap gap-2" role="tablist">
            {[{ id: "all", label: "All" }, ...CATEGORIES].map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={filter === cat.id}
                onClick={() => setFilter(cat.id as Category | "all")}
                className={`rounded-full px-3 py-1.5 text-sm font-medium ${
                  filter === cat.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-900"
                    : "border border-zinc-300 text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {productsError && (
            <p className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
              {productsError}
            </p>
          )}
          {!productsLoaded && (
            <p className="mt-4 text-sm text-zinc-500">Loading products...</p>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {visible.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onAdd={() => addToCart(product.id)}
              />
            ))}
          </div>
        </section>

        <aside className="rounded-xl border border-zinc-200 bg-white p-4 lg:sticky lg:top-6 lg:self-start dark:border-zinc-800 dark:bg-zinc-900">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Cart ({itemCount})
          </h2>

          {orderPlaced && (
            <p className="mt-3 rounded-md bg-green-50 p-3 text-sm text-green-800 dark:bg-green-950 dark:text-green-300">
              Demo checkout: your cart was cleared. Nothing was saved or paid.
            </p>
          )}

          {lines.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">Your cart is empty.</p>
          ) : (
            <>
              <ul className="mt-3 flex flex-col gap-3">
                {lines.map(({ product, quantity }) => (
                  <li
                    key={product.id}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">
                        {product.name}
                      </p>
                      <p className="text-zinc-500">
                        {formatPrice(product.price)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Decrease ${product.name}`}
                        onClick={() => setQuantity(product.id, quantity - 1)}
                        className="h-7 w-7 rounded-md border border-zinc-300 dark:border-zinc-700"
                      >
                        −
                      </button>
                      <span className="w-5 text-center">{quantity}</span>
                      <button
                        type="button"
                        aria-label={`Increase ${product.name}`}
                        onClick={() => setQuantity(product.id, quantity + 1)}
                        className="h-7 w-7 rounded-md border border-zinc-300 dark:border-zinc-700"
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-200 pt-3 font-medium dark:border-zinc-800">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>

              <button
                type="button"
                onClick={placeOrder}
                className="mt-4 w-full rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
              >
                Place order
              </button>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

function ProductCard({
  product,
  onAdd,
}: {
  product: Product;
  onAdd: () => void;
}) {
  return (
    <article className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs uppercase tracking-wide text-zinc-500">
        {CATEGORIES.find((c) => c.id === product.category)?.label}
      </p>
      <h3 className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">
        {product.name}
      </h3>
      <p className="mt-1 flex-1 text-sm text-zinc-600 dark:text-zinc-400">
        {product.description}
      </p>
      <div className="mt-4 flex items-center justify-between">
        <span className="font-semibold text-zinc-900 dark:text-zinc-50">
          {formatPrice(product.price)}
        </span>
        <button
          type="button"
          onClick={onAdd}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
        >
          Add to cart
        </button>
      </div>
    </article>
  );
}
