import { api } from "./api";

export type MediaItem = {
  id?: string;
  url: string;
  publicId: string;
  resourceType: "image" | "video";
  sortOrder?: number;
};

export type ProductVariant = {
  id?: string;
  name: string;
  price: number;
  stock: number;
  media?: MediaItem[];
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
  media?: MediaItem[];
  variants: ProductVariant[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  createdAt?: string;
};

export type ProductFormInput = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  isActive: boolean;
  media?: MediaItem[];
  variants: {
    name: string;
    price: number;
    stock: number;
    media?: MediaItem[];
  }[];
};

export async function fetchProducts(): Promise<Product[]> {
  const res = await api<{ success: boolean; data: Product[] }>("/products");
  return res.data;
}

export async function fetchProduct(id: string): Promise<Product> {
  const res = await api<{ success: boolean; data: Product }>(`/products/${id}`);
  return res.data;
}

export async function fetchProductBySlug(slug: string): Promise<Product> {
  const res = await api<{ success: boolean; data: Product }>(
    `/products/${slug}`,
  );
  return res.data;
}

export async function createProduct(data: ProductFormInput): Promise<Product> {
  const res = await api<{ success: boolean; data: Product }>("/products", {
    method: "POST",
    body: data,
  });
  return res.data;
}

export async function updateProduct(
  id: string,
  data: Partial<ProductFormInput>,
): Promise<Product> {
  const res = await api<{ success: boolean; data: Product }>(
    `/products/${id}`,
    { method: "PATCH", body: data },
  );
  return res.data;
}

export async function deleteProduct(id: string): Promise<void> {
  await api(`/products/${id}`, { method: "DELETE" });
}

export type VariantInput = {
  name: string;
  price: number;
  stock: number;
  media?: MediaItem[];
};

export async function fetchVariants(
  productId: string,
): Promise<ProductVariant[]> {
  const res = await api<{ success: boolean; data: ProductVariant[] }>(
    `/products/${productId}/variants`,
  );
  return res.data;
}

export async function addVariant(
  productId: string,
  data: VariantInput,
): Promise<ProductVariant> {
  const res = await api<{ success: boolean; data: ProductVariant }>(
    `/products/${productId}/variants`,
    { method: "POST", body: data },
  );
  return res.data;
}

export async function updateVariant(
  productId: string,
  variantId: string,
  data: Partial<VariantInput>,
): Promise<ProductVariant> {
  const res = await api<{ success: boolean; data: ProductVariant }>(
    `/products/${productId}/variants/${variantId}`,
    { method: "PATCH", body: data },
  );
  return res.data;
}

export async function deleteVariant(
  productId: string,
  variantId: string,
): Promise<void> {
  await api(`/products/${productId}/variants/${variantId}`, {
    method: "DELETE",
  });
}

export async function fetchCategories(): Promise<Category[]> {
  const res = await api<{ success: boolean; data: Category[] }>("/categories");
  return res.data;
}

export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function toRupees(paise: number): number {
  return paise / 100;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function createCategory(data: {
  name: string;
  slug: string;
}): Promise<Category> {
  const res = await api<{ success: boolean; data: Category }>("/categories", {
    method: "POST",
    body: data,
  });
  return res.data;
}

export async function updateCategory(
  id: string,
  data: Partial<{ name: string; slug: string }>,
): Promise<Category> {
  const res = await api<{ success: boolean; data: Category }>(
    `/categories/${id}`,
    { method: "PATCH", body: data },
  );
  return res.data;
}

export async function deleteCategory(id: string): Promise<void> {
  await api(`/categories/${id}`, { method: "DELETE" });
}