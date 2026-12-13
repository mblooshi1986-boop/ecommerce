// Product catalog for the shop. Prices are in AED; edit here to change them.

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

export const PRODUCTS: Product[] = [
  // Sessions
  {
    id: "pt-single",
    name: "Personal training session",
    description: "One-hour one-to-one session with a trainer.",
    price: 150,
    category: "sessions",
  },
  {
    id: "pt-pack-5",
    name: "Personal training pack (5 sessions)",
    description: "Five one-hour sessions, valid for 3 months.",
    price: 650,
    category: "sessions",
  },
  {
    id: "nutrition-consult",
    name: "Nutrition consultation",
    description: "45-minute plan review with a nutrition coach.",
    price: 200,
    category: "sessions",
  },

  // Drinks
  {
    id: "whey-shake",
    name: "Whey protein shake",
    description: "Ready-to-drink vanilla protein shake, 330 ml.",
    price: 18,
    category: "drinks",
  },
  {
    id: "electrolyte",
    name: "Electrolyte drink",
    description: "Lemon-lime electrolyte drink, 500 ml.",
    price: 8,
    category: "drinks",
  },
  {
    id: "pre-workout",
    name: "Pre-workout drink",
    description: "Energy drink for training, 330 ml.",
    price: 15,
    category: "drinks",
  },

  // Clothing
  {
    id: "tshirt",
    name: "Training T-shirt",
    description: "Breathable quick-dry fabric, unisex fit.",
    price: 85,
    category: "clothing",
  },
  {
    id: "shorts",
    name: "Training shorts",
    description: "Lightweight shorts with zip pocket.",
    price: 95,
    category: "clothing",
  },
  {
    id: "hoodie",
    name: "Gym hoodie",
    description: "Warm fleece-lined hoodie for warm-ups and cool-downs.",
    price: 180,
    category: "clothing",
  },
  {
    id: "socks-3",
    name: "Training socks (3-pack)",
    description: "Cushioned socks for lifting and cardio.",
    price: 40,
    category: "clothing",
  },

  // Equipment
  {
    id: "straps",
    name: "Lifting straps",
    description: "Padded straps for heavy pulling exercises.",
    price: 45,
    category: "equipment",
  },
  {
    id: "bands",
    name: "Resistance band set",
    description: "Set of five bands with different resistance levels.",
    price: 120,
    category: "equipment",
  },
  {
    id: "dumbbells",
    name: "Adjustable dumbbell pair",
    description: "Adjustable from 2 to 24 kg per hand.",
    price: 899,
    category: "equipment",
  },
  {
    id: "yoga-mat",
    name: "Yoga mat",
    description: "Non-slip 6 mm mat with carry strap.",
    price: 110,
    category: "equipment",
  },
  {
    id: "gloves",
    name: "Training gloves",
    description: "Grip gloves with wrist support.",
    price: 60,
    category: "equipment",
  },
];

const currency = new Intl.NumberFormat("en-AE", {
  style: "currency",
  currency: "AED",
});

export function formatPrice(amount: number) {
  return currency.format(amount);
}
