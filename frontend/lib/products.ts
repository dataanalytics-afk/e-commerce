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

/** Block kinds a product's rich description can contain. */
export type DescriptionBlockType =
  | "heading"
  | "paragraph"
  | "bullet_list"
  | "numbered_list"
  | "note"
  | "divider";

/** Shape sent to the API when creating or updating a product. */
export type DescriptionBlockPayload =
  | { type: "heading"; level?: 2 | 3 | 4; content: string }
  | { type: "paragraph"; content: string }
  | { type: "bullet_list"; items: string[] }
  | { type: "numbered_list"; items: string[] }
  | { type: "note"; content: string }
  | { type: "divider" };

/** Shape returned by the API; includes ids and ordering. */
export type DescriptionBlock = DescriptionBlockPayload & {
  id?: string;
  sortOrder?: number;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  categoryId: string;
  subcategoryId?: string | null;
  description: string;
  sku?: string | null;
  hsnCode?: string | null;
  gstRate?: number | null;
  brand?: string | null;
  grade?: string | null;
  capacity?: string | null;
  size?: string | null;
  specs?: Record<string, string>;
  sourceUrl?: string | null;
  descriptionBlocks?: DescriptionBlock[];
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

export type Subcategory = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  createdAt?: string;
};

export type ProductFormInput = {
  name: string;
  slug: string;
  categoryId: string;
  subcategoryId?: string | null;
  description: string;
  sku?: string | null;
  hsnCode?: string | null;
  gstRate?: number | null;
  brand?: string | null;
  grade?: string | null;
  capacity?: string | null;
  size?: string | null;
  specs?: Record<string, string>;
  sourceUrl?: string | null;
  descriptionBlocks?: DescriptionBlockPayload[];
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

export async function fetchSubcategories(
  categoryId?: string,
): Promise<Subcategory[]> {
  const qs = categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : "";
  const res = await api<{ success: boolean; data: Subcategory[] }>(
    `/subcategories${qs}`,
  );
  return res.data;
}

export async function createSubcategory(data: {
  categoryId: string;
  name: string;
  slug: string;
}): Promise<Subcategory> {
  const res = await api<{ success: boolean; data: Subcategory }>(
    "/subcategories",
    { method: "POST", body: data },
  );
  return res.data;
}

export async function updateSubcategory(
  id: string,
  data: Partial<{ categoryId: string; name: string; slug: string }>,
): Promise<Subcategory> {
  const res = await api<{ success: boolean; data: Subcategory }>(
    `/subcategories/${id}`,
    { method: "PATCH", body: data },
  );
  return res.data;
}

export async function deleteSubcategory(id: string): Promise<void> {
  await api(`/subcategories/${id}`, { method: "DELETE" });
}
