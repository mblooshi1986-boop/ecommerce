// Browser-only shopping cart. Stored in localStorage; no server involved.

export type CartItem = {
  productId: string;
  quantity: number;
};

export const CART_KEY = "shop-cart";

// Listeners are notified after each write so React subscribers re-read.
const listeners = new Set<() => void>();

export function subscribeCart(callback: () => void) {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

// Raw JSON string, or "[]" when the cart is empty.
export function readCart() {
  return localStorage.getItem(CART_KEY) ?? "[]";
}

export function writeCart(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  listeners.forEach((listener) => listener());
}

// Keeps only well-formed items, so corrupt storage can't break the page.
export function parseCart(raw: string | null): CartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item?.productId === "string" &&
        Number.isInteger(item?.quantity) &&
        item.quantity > 0,
    );
  } catch {
    return [];
  }
}
