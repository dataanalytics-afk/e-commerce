"use client";

import type { Category, MediaItem, Product, Subcategory } from "@/lib/products";
import { toRupees } from "@/lib/products";

type Props = {
  products: Product[];
  categories: Category[];
  subcategories?: Subcategory[];
  expandedIds: Set<string>;
  onToggle: (id: string) => void;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
};

function firstImage(items?: MediaItem[]) {
  return items?.find((m) => m.resourceType === "image")?.url;
}

function minPrice(p: Product) {
  if (!p.variants?.length) return null;
  return Math.min(...p.variants.map((v) => v.price));
}

export default function ProductAccordionList({
  products,
  categories,
  subcategories = [],
  expandedIds,
  onToggle,
  onEdit,
  onDelete,
}: Props) {
  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "—";

  const subcategoryName = (id?: string | null) =>
    id ? subcategories.find((s) => s.id === id)?.name : undefined;

  if (products.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 px-6 py-12 text-center text-gray-400">
        No products yet. Click &quot;Add Product&quot; to create one.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {products.map((p) => {
        const open = expandedIds.has(p.id);
        const thumb = firstImage(p.media);
        const price = minPrice(p);

        return (
          <div
            key={p.id}
            className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
          >
            <button
              type="button"
              onClick={() => onToggle(p.id)}
              className="w-full flex items-center gap-4 px-4 sm:px-6 py-4 text-left hover:bg-gray-50 transition"
            >
              <div className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 text-xs">
                    No img
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="font-semibold text-gray-900 truncate">{p.name}</div>
                <div className="text-xs text-gray-400 truncate">
                  {p.slug} · {categoryName(p.categoryId)}
                  {subcategoryName(p.subcategoryId)
                    ? ` › ${subcategoryName(p.subcategoryId)}`
                    : ""}
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      p.isActive
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {p.isActive ? "Active" : "Inactive"}
                  </span>
                  <span className="text-xs text-gray-500">
                    {p.variants?.length ?? 0} variant
                    {(p.variants?.length ?? 0) !== 1 ? "s" : ""}
                  </span>
                  {price != null && (
                    <span className="text-xs font-semibold text-amber-600">
                      from ₹{toRupees(price).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <svg
                className={`w-5 h-5 text-gray-400 shrink-0 transition-transform ${
                  open ? "rotate-180" : ""
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            {open && (
              <div className="border-t border-gray-100 px-4 sm:px-6 py-4 space-y-4 bg-gray-50/50">
                {(p.media?.length ?? 0) > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Product media
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {p.media!.map((m) => (
                        <div
                          key={m.id ?? m.publicId}
                          className="w-20 h-20 rounded-lg overflow-hidden border border-gray-200 bg-white"
                        >
                          {m.resourceType === "video" ? (
                            <video
                              src={m.url}
                              className="w-full h-full object-cover"
                              muted
                              controls
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={m.url}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <p className="text-sm text-gray-600 line-clamp-2">{p.description}</p>

                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Variants
                  </h4>
                  <div className="space-y-2">
                    {(p.variants || []).map((v) => {
                      const vThumb = firstImage(v.media);
                      return (
                        <div
                          key={v.id ?? v.name}
                          className="bg-white rounded-xl border border-gray-200 p-3 flex gap-3"
                        >
                          <div className="w-12 h-12 shrink-0 rounded-lg overflow-hidden bg-gray-100">
                            {vThumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={vThumb}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-300 text-[10px]">
                                —
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-gray-900 text-sm">
                              {v.name}
                            </div>
                            <div className="text-xs text-gray-500 mt-0.5">
                              <span className="text-amber-600 font-semibold">
                                ₹{toRupees(v.price).toLocaleString()}
                              </span>
                              <span className="mx-1">·</span>
                              stock {v.stock}
                            </div>
                            {(v.media?.length ?? 0) > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {v.media!.map((m) => (
                                  <div
                                    key={m.id ?? m.publicId}
                                    className="w-10 h-10 rounded-md overflow-hidden border border-gray-100"
                                  >
                                    {m.resourceType === "video" ? (
                                      <video
                                        src={m.url}
                                        className="w-full h-full object-cover"
                                        muted
                                      />
                                    ) : (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img
                                        src={m.url}
                                        alt=""
                                        className="w-full h-full object-cover"
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onEdit(p)}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(p)}
                    className="px-4 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}