import type {
  DescriptionBlock,
  DescriptionBlockPayload,
  DescriptionBlockType,
  MediaItem,
} from "@/lib/products";

export type VariantForm = {
  id?: string;
  name: string;
  priceRupees: string;
  stock: string;
  media: MediaItem[];
};

/** One editable block in the admin form. `content` holds newline-separated items for lists. */
export type BlockForm = {
  key: string;
  type: DescriptionBlockType;
  level: number;
  content: string;
};

export type FormState = {
  name: string;
  slug: string;
  categoryId: string;
  subcategoryId: string;
  description: string;
  sku: string;
  brand: string;
  grade: string;
  capacity: string;
  size: string;
  specsJson: string;
  sourceUrl: string;
  hsnCode: string;
  gstRate: string;
  descriptionBlocks: BlockForm[];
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
  subcategoryId: "",
  description: "",
  sku: "",
  brand: "",
  grade: "",
  capacity: "",
  size: "",
  specsJson: "{}",
  sourceUrl: "",
  hsnCode: "",
  gstRate: "",
  descriptionBlocks: [],
  isActive: true,
  media: [],
  variants: [emptyVariant()],
});

let keyCounter = 0;
const newKey = () => `blk-${Date.now().toString(36)}-${keyCounter++}`;

export const newBlock = (type: DescriptionBlockType): BlockForm => ({
  key: newKey(),
  type,
  level: 2,
  content: "",
});

/** API response block -> editable form block */
export function blockFromApi(block: DescriptionBlock): BlockForm {
  const key = block.id ?? newKey();
  switch (block.type) {
    case "heading":
      return { key, type: block.type, level: block.level ?? 2, content: block.content };
    case "paragraph":
    case "note":
      return { key, type: block.type, level: 2, content: block.content };
    case "bullet_list":
    case "numbered_list":
      return { key, type: block.type, level: 2, content: block.items.join("\n") };
    case "divider":
      return { key, type: block.type, level: 2, content: "" };
  }
}

/**
 * Editable form block -> API payload. Returns null for blocks with no content,
 * so half-filled blocks the admin left behind are dropped instead of failing the save.
 */
export function blockToApi(block: BlockForm): DescriptionBlockPayload | null {
  const text = block.content.trim();
  switch (block.type) {
    case "divider":
      return { type: "divider" };
    case "heading":
      return text ? { type: "heading", level: block.level as 2 | 3 | 4, content: text } : null;
    case "paragraph":
    case "note":
      return text ? { type: block.type, content: text } : null;
    case "bullet_list":
    case "numbered_list": {
      const items = text
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      return items.length > 0 ? { type: block.type, items } : null;
    }
  }
}

export function blocksToApi(blocks: BlockForm[]): DescriptionBlockPayload[] {
  return blocks
    .map(blockToApi)
    .filter((b): b is DescriptionBlockPayload => b !== null);
}
