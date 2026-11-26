"use client";

import { FormEvent } from "react";
import type { Category, Subcategory } from "@/lib/products";
import { slugify } from "@/lib/products";
import MediaUploader from "@/components/admin/MediaUploader";
import DescriptionBlockEditor from "@/components/admin/DescriptionBlockEditor";
import type { FormState, VariantForm } from "@/components/admin/productTypes";

type Props = {
  open: boolean;
  editing: boolean;
  form: FormState;
  categories: Category[];
  subcategories: Subcategory[];
  saving: boolean;
  formError: string;
  onClose: () => void;
  onSubmit: (e: FormEvent) => void;
  onChange: (patch: Partial<FormState>) => void;
  onNameChange: (name: string) => void;
  onVariantChange: (index: number, patch: Partial<VariantForm>) => void;
  onAddVariant: () => void;
  onRemoveVariant: (index: number) => void;
};

export default function ProductFormModal({
  open,
  editing,
  form,
  categories,
  subcategories,
  saving,
  formError,
  onClose,
  onSubmit,
  onChange,
  onNameChange,
  onVariantChange,
  onAddVariant,
  onRemoveVariant,
}: Props) {
  if (!open) return null;

  const subcategoriesForCategory = subcategories.filter(
    (s) => s.categoryId === form.categoryId,
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center sticky top-0 bg-white z-10">
          <h3 className="font-bold text-lg text-gray-900">
            {editing ? "Edit Product" : "Add Product"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-xl leading-none"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="px-6 py-5 space-y-4">
          {formError && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => onNameChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none"
              placeholder="Automotive Lubricant 5L"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Slug</label>
            <input
              required
              value={form.slug}
              onChange={(e) => onChange({ slug: slugify(e.target.value) })}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none font-mono text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">SKU<input value={form.sku} onChange={e => onChange({ sku: e.target.value })} maxLength={100} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">Brand<input value={form.brand} onChange={e => onChange({ brand: e.target.value })} maxLength={100} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">Grade<input value={form.grade} onChange={e => onChange({ grade: e.target.value })} maxLength={100} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">Capacity<input value={form.capacity} onChange={e => onChange({ capacity: e.target.value })} maxLength={100} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">Size<input value={form.size} onChange={e => onChange({ size: e.target.value })} maxLength={100} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">Source URL<input type="url" value={form.sourceUrl} onChange={e => onChange({ sourceUrl: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
          </div>
          <label className="block text-sm font-medium text-gray-700">Specifications JSON<textarea rows={3} value={form.specsJson} onChange={e => onChange({ specsJson: e.target.value })} className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 font-mono text-xs" /></label>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
            <select
              required
              value={form.categoryId}
              onChange={(e) =>
                onChange({ categoryId: e.target.value, subcategoryId: "" })
              }
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none bg-white"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-400">
              Default: Batteries, Lubricants, Tyres (admin can add more)
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Subcategory <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <select
              value={form.subcategoryId}
              onChange={(e) => onChange({ subcategoryId: e.target.value })}
              disabled={!form.categoryId}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none bg-white disabled:bg-gray-50 disabled:text-gray-400"
            >
              <option value="">
                {form.categoryId ? "No subcategory" : "Choose a category first"}
              </option>
              {subcategoriesForCategory.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            {form.categoryId && subcategoriesForCategory.length === 0 && (
              <p className="mt-1 text-xs text-gray-400">
                No subcategories for this category yet. Add them under Categories.
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Short summary
            </label>
            <p className="text-xs text-gray-400 mb-1">
              Shown in product listings. Put detailed content in the sections below.
            </p>
            <textarea
              required
              rows={3}
              value={form.description}
              onChange={(e) => onChange({ description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-gray-300 focus:ring-2 focus:ring-amber-500 outline-none resize-none"
            />
          </div>

          <DescriptionBlockEditor
            blocks={form.descriptionBlocks}
            onChange={(descriptionBlocks) => onChange({ descriptionBlocks })}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-gray-700">HSN code<input value={form.hsnCode} onChange={e => onChange({ hsnCode: e.target.value.replace(/\D/g, "").slice(0, 12) })} inputMode="numeric" minLength={4} maxLength={12} placeholder="4 to 12 digits" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
            <label className="text-sm font-medium text-gray-700">GST rate (%)<input type="number" min="0" max="100" step="1" value={form.gstRate} onChange={e => onChange({ gstRate: e.target.value })} placeholder="e.g. 18" className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2" /></label>
          </div>
          <p className="text-xs text-gray-500">Both fields must be verified before customers can place an order. Enter tax inclusive prices.</p>

          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => onChange({ isActive: e.target.checked })}
              className="rounded border-gray-300 text-amber-500 focus:ring-amber-500"
            />
            Active (visible to customers)
          </label>

          <MediaUploader
            folder="products"
            label="Product images & videos"
            value={form.media}
            onChange={(media) => onChange({ media })}
          />

          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="text-sm font-medium text-gray-700">Variants</label>
              <button
                type="button"
                onClick={onAddVariant}
                className="text-xs text-amber-600 font-medium hover:underline"
              >
                + Add variant
              </button>
            </div>
            <div className="space-y-3">
              {form.variants.map((v, i) => (
                <div
                  key={v.id ?? `new-${i}`}
                  className="p-3 rounded-xl bg-gray-50 border border-gray-100 space-y-3"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-gray-500">
                      Variant {i + 1}
                      {v.id ? " · existing" : " · new"}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveVariant(i)}
                      disabled={form.variants.length === 1}
                      className="text-xs text-red-500 disabled:opacity-30 hover:underline"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-xs text-gray-500">Name</label>
                      <input
                        value={v.name}
                        onChange={(e) => onVariantChange(i, { name: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-sm outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={v.priceRupees}
                        onChange={(e) =>
                          onVariantChange(i, { priceRupees: e.target.value })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-sm outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-gray-500">Stock</label>
                      <input
                        type="number"
                        min="0"
                        value={v.stock}
                        onChange={(e) => onVariantChange(i, { stock: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-gray-300 text-sm outline-none focus:ring-1 focus:ring-amber-500"
                      />
                    </div>
                  </div>

                  <MediaUploader
                    folder="variants"
                    label="Variant images & videos"
                    value={v.media}
                    onChange={(media) => onVariantChange(i, { media })}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-full bg-amber-500 hover:bg-amber-600 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {saving ? "Saving…" : editing ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
