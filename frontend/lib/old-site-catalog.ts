import source from "@/data/old-site-products.json";

export type OldSiteProduct = {
  sourceId: number; sourceUrl: string; name: string; slug: string;
  category: "lubricants"; brand: string; grade: string | null;
  capacity: string | null; size: string | null; summary: string;
  description: string; specs: Record<string, string>; sku: string | null;
  pricePaise: number | null; stock: number | null;
  hsnCode?: string | null; gstRate?: number | null;
  imageSource: string | null; imageLocal: string | null;
};

export const oldSiteProducts = source as OldSiteProduct[];
export function findOldSiteProduct(slug: string) {
  return oldSiteProducts.find(product => product.slug === slug);
}
