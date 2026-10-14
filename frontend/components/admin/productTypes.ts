import type { MediaItem } from "@/lib/products";

export type VariantForm = {
  id?: string;
  name: string;
  priceRupees: string;
  stock: string;
  media: MediaItem[];
};

export type FormState = {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  isActive: boolean;
  media: MediaItem[];
  variants: VariantForm[];
};

export const emptyVariant = (): VariantForm => ({
  name: "Default",
  priceRupees: "",
  stock: "0",
  media: [],
});

export const emptyForm = (): FormState => ({
  name: "",
  slug: "",
  categoryId: "",
  description: "",
  isActive: true,
  media: [],
  variants: [emptyVariant()],
});