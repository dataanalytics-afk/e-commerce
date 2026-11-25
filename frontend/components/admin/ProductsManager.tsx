"use client";

import { errorMessage } from "@/lib/api";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  Category,
  MediaItem,
  Product,
  ProductFormInput,
  Subcategory,
  addVariant,
  createProduct,
  deleteProduct,
  deleteVariant,
  fetchCategories,
  fetchProducts,
  fetchSubcategories,
  slugify,
  toPaise,
  toRupees,
  updateProduct,
  updateVariant,
} from "@/lib/products";
import ProductAccordionList from "@/components/admin/ProductAccordionList";
import ProductFormModal from "@/components/admin/ProductFormModal";
import BulkCsvImport from "@/components/admin/BulkCsvImport";
import OldSiteImportReview from "@/components/admin/OldSiteImportReview";
import {
  blockFromApi,
  blocksToApi,
  emptyForm,
  emptyVariant,
  type FormState,
} from "@/components/admin/productTypes";

function productToForm(p: Product): FormState {
  return {
    name: p.name,
    slug: p.slug,
    categoryId: p.categoryId,
    subcategoryId: p.subcategoryId ?? "",
    description: p.description,
    sku: p.sku ?? "",
    brand: p.brand ?? "",
    grade: p.grade ?? "",
    capacity: p.capacity ?? "",
    size: p.size ?? "",
    specsJson: JSON.stringify(p.specs ?? {}, null, 2),
    sourceUrl: p.sourceUrl ?? "",
    hsnCode: p.hsnCode ?? "",
    gstRate: p.gstRate === null || p.gstRate === undefined ? "" : String(p.gstRate),
    descriptionBlocks: (p.descriptionBlocks ?? []).map(blockFromApi),
    isActive: p.isActive,
    media: (p.media || []).map((m) => ({ ...m })),
    variants:
      p.variants?.length > 0
        ? p.variants.map((v) => ({
            id: v.id,
            name: v.name,
            priceRupees: String(toRupees(v.price)),
            stock: String(v.stock),
            media: (v.media || []).map((m) => ({ ...m })),
          }))
        : [emptyVariant()],
  };
}

function toMediaPayload(items: MediaItem[]) {
  return items.map((m, i) => ({
    url: m.url,
    publicId: m.publicId,
    resourceType: m.resourceType,
    sortOrder: m.sortOrder ?? i,
  }));
}

function formToCreatePayload(form: FormState): ProductFormInput {
  return {
    name: form.name.trim(),
    slug: form.slug.trim(),
    categoryId: form.categoryId,
    subcategoryId: form.subcategoryId || null,
    description: form.description.trim(),
    sku: form.sku.trim() || null,
    brand: form.brand.trim() || null,
    grade: form.grade.trim() || null,
    capacity: form.capacity.trim() || null,
    size: form.size.trim() || null,
    specs: JSON.parse(form.specsJson),
    sourceUrl: form.sourceUrl.trim() || null,
    hsnCode: form.hsnCode.trim() || null,
    gstRate: form.gstRate === "" ? null : Number(form.gstRate),
    descriptionBlocks: blocksToApi(form.descriptionBlocks),
    isActive: form.isActive,
    media: toMediaPayload(form.media),
    variants: form.variants.map((v) => ({
      name: v.name.trim() || "Default",
      price: toPaise(Number(v.priceRupees) || 0),
      stock: Math.max(0, parseInt(v.stock, 10) || 0),
      media: toMediaPayload(v.media),
    })),
  };
}

export default function ProductsManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [originalVariantIds, setOriginalVariantIds] = useState<string[]>([]);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [prods, cats, subs] = await Promise.all([
        fetchProducts(),
        fetchCategories(),
        // Subcategories are optional; don't fail the whole page if they can't load
        fetchSubcategories().catch(() => [] as Subcategory[]),
      ]);
      setProducts(prods);
      setCategories(cats);
      setSubcategories(subs);
    } catch (err) {
      setError(errorMessage(err, "Failed to load products"));
    } finally {
      setLoading(false);
    }
  }, []);

  // first load runs after mount (state is only set from the async callback)
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openCreate = () => {
    setEditing(null);
    setOriginalVariantIds([]);
    setForm(emptyForm());
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setOriginalVariantIds(
      (p.variants || []).map((v) => v.id).filter(Boolean) as string[],
    );
    setForm(productToForm(p));
    setFormError("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setOriginalVariantIds([]);
    setFormError("");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      if (!form.name.trim() || !form.slug.trim() || !form.categoryId) {
        throw new Error("Name, slug and category are required");
      }
      if (form.description.trim().length < 10) {
        throw new Error("Description must be at least 10 characters");
      }
      let specs: Record<string, string>;
      try {
        specs = JSON.parse(form.specsJson);
        if (!specs || Array.isArray(specs) || typeof specs !== "object" || Object.values(specs).some(value => typeof value !== "string")) throw new Error();
      } catch {
        throw new Error("Specifications must be a JSON object with text values");
      }
      if (form.isActive && (!form.sku.trim() || !/^\d{4,12}$/.test(form.hsnCode) || form.gstRate === "")) {
        throw new Error("Active products need an SKU, HSN code and GST rate before they can be sold");
      }
      if (form.variants.some(v => !Number.isFinite(Number(v.priceRupees)) || Number(v.priceRupees) <= 0 ||
        !Number.isInteger(Number(v.stock)) || Number(v.stock) < 0 || v.stock.trim() === "")) {
        throw new Error("Each variant needs a positive price and a whole-number stock of zero or more");
      }

      if (editing) {
        await updateProduct(editing.id, {
          name: form.name.trim(),
          slug: form.slug.trim(),
          categoryId: form.categoryId,
          subcategoryId: form.subcategoryId || null,
          description: form.description.trim(),
          sku: form.sku.trim() || null,
          brand: form.brand.trim() || null,
          grade: form.grade.trim() || null,
          capacity: form.capacity.trim() || null,
          size: form.size.trim() || null,
          specs,
          sourceUrl: form.sourceUrl.trim() || null,
          hsnCode: form.hsnCode.trim() || null,
          gstRate: form.gstRate === "" ? null : Number(form.gstRate),
          descriptionBlocks: blocksToApi(form.descriptionBlocks),
          isActive: form.isActive,
          media: toMediaPayload(form.media),
        });

        const currentIds = form.variants
          .map((v) => v.id)
          .filter(Boolean) as string[];

        for (const variantId of originalVariantIds.filter(
          (id) => !currentIds.includes(id),
        )) {
          await deleteVariant(editing.id, variantId);
        }

        for (const v of form.variants) {
          const payload = {
            name: v.name.trim() || "Default",
            price: toPaise(Number(v.priceRupees) || 0),
            stock: Math.max(0, parseInt(v.stock, 10) || 0),
            media: toMediaPayload(v.media),
          };
          if (v.id) await updateVariant(editing.id, v.id, payload);
          else await addVariant(editing.id, payload);
        }
      } else {
        await createProduct(formToCreatePayload(form));
      }

      closeModal();
      await load();
    } catch (err) {
      setFormError(errorMessage(err, "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: Product) => {
    if (!confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await deleteProduct(p.id);
      await load();
    } catch (err) {
      alert(errorMessage(err, "Delete failed"));
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-center text-gray-400 animate-pulse">
        Loading products…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg text-gray-900">
          Products{" "}
          <span className="text-sm font-normal text-gray-500">
            ({products.length})
          </span>
        </h2>
        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium transition"
        >
          + Add Product
        </button>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}{" "}
          <button type="button" onClick={load} className="underline ml-2">
            Retry
          </button>
        </div>
      )}

      <OldSiteImportReview />
      <BulkCsvImport categories={categories} products={products} onImported={load} />

      <ProductAccordionList
        products={products}
        categories={categories}
        subcategories={subcategories}
        expandedIds={expandedIds}
        onToggle={toggleExpand}
        onEdit={openEdit}
        onDelete={handleDelete}
      />

      {categories.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-2 text-sm">Categories</h3>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <span
                key={c.id}
                className="px-3 py-1.5 rounded-full bg-gray-100 text-sm text-gray-700"
              >
                {c.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        editing={!!editing}
        form={form}
        categories={categories}
        subcategories={subcategories}
        saving={saving}
        formError={formError}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
        onNameChange={(name) =>
          setForm((f) => ({
            ...f,
            name,
            slug: editing ? f.slug : slugify(name),
          }))
        }
        onVariantChange={(index, patch) =>
          setForm((f) => ({
            ...f,
            variants: f.variants.map((v, i) =>
              i === index ? { ...v, ...patch } : v,
            ),
          }))
        }
        onAddVariant={() =>
          setForm((f) => ({ ...f, variants: [...f.variants, emptyVariant()] }))
        }
        onRemoveVariant={(index) =>
          setForm((f) => ({
            ...f,
            variants:
              f.variants.length > 1
                ? f.variants.filter((_, i) => i !== index)
                : f.variants,
          }))
        }
      />
    </div>
  );
}
