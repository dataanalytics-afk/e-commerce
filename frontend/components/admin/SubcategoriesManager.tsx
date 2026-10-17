"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  createSubcategory,
  deleteSubcategory,
  fetchCategories,
  fetchSubcategories,
  slugify,
  updateSubcategory,
  type Category,
  type Subcategory,
} from "@/lib/products";
import { useToast } from "@/lib/toast";
import { Skeleton } from "@/components/Skeleton";

function errorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

async function loadAll() {
  const [categories, subcategories] = await Promise.all([
    fetchCategories(),
    fetchSubcategories(),
  ]);
  return { categories, subcategories };
}

export default function SubcategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<Subcategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategoryId, setFilterCategoryId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [editing, setEditing] = useState<Subcategory | null>(null);
  const [saving, setSaving] = useState(false);
  const { success, error: toastError } = useToast();

  // Initial load runs inside the effect; later reloads go through `reload`.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await loadAll();
        if (cancelled) return;
        setCategories(data.categories);
        setSubcategories(data.subcategories);
      } catch (err) {
        if (!cancelled) toastError(errorMessage(err, "Failed to load subcategories"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reload = async () => {
    const data = await loadAll();
    setCategories(data.categories);
    setSubcategories(data.subcategories);
  };

  const categoryName = (id: string) =>
    categories.find((c) => c.id === id)?.name ?? "—";

  const reset = () => {
    setName("");
    setSlug("");
    setEditing(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!categoryId) {
      toastError("Choose a category first");
      return;
    }
    setSaving(true);
    try {
      const payload = { categoryId, name: name.trim(), slug: slug.trim() };
      if (editing) {
        await updateSubcategory(editing.id, payload);
        success("Subcategory updated");
      } else {
        await createSubcategory(payload);
        success("Subcategory created");
      }
      reset();
      await reload();
    } catch (err) {
      toastError(errorMessage(err, "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const onEdit = (s: Subcategory) => {
    setEditing(s);
    setCategoryId(s.categoryId);
    setName(s.name);
    setSlug(s.slug);
  };

  const onDelete = async (s: Subcategory) => {
    if (!confirm(`Delete subcategory "${s.name}"? Products keep their other details.`)) return;
    try {
      await deleteSubcategory(s.id);
      success("Subcategory deleted");
      await reload();
    } catch (err) {
      toastError(errorMessage(err, "Delete failed"));
    }
  };

  const visible = filterCategoryId
    ? subcategories.filter((s) => s.categoryId === filterCategoryId)
    : subcategories;

  return (
    <div className="space-y-4 pt-4 border-t border-gray-200">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg text-gray-900">Subcategories</h2>
        <span className="text-xs text-gray-400">
          Groups inside a category, e.g. Lubricants → Engine Oils
        </span>
      </div>

      {categories.length === 0 && !loading && (
        <div className="px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
          Create a category first, then add subcategories under it.
        </div>
      )}

      <form
        onSubmit={onSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-sm"
      >
        <h3 className="font-semibold text-gray-800 text-sm">
          {editing ? "Edit subcategory" : "Add subcategory"}
        </h3>
        <div>
          <label className="text-xs text-gray-500">Category</label>
          <select
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 text-sm outline-none focus:ring-2 focus:ring-amber-500 bg-white"
          >
            <option value="">Select category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs text-gray-500">Name</label>
          <input
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!editing) setSlug(slugify(e.target.value));
            }}
            className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 text-sm outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>
        <div>
          <label className="text-xs text-gray-500">Slug</label>
          <input
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            className="w-full mt-1 px-3 py-2 rounded-xl border border-gray-300 text-sm outline-none focus:ring-2 focus:ring-amber-500 font-mono"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-sm font-semibold"
          >
            {saving ? "Saving…" : editing ? "Update" : "Create"}
          </button>
          {editing && (
            <button
              type="button"
              onClick={reset}
              className="px-4 py-2 rounded-xl border text-sm text-gray-600"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-500">Show</label>
        <select
          value={filterCategoryId}
          onChange={(e) => setFilterCategoryId(e.target.value)}
          className="px-2 py-1.5 rounded-lg border border-gray-300 text-xs bg-white"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 shadow-sm">
          {visible.length === 0 ? (
            <li className="px-5 py-8 text-center text-gray-400 text-sm">
              No subcategories yet
            </li>
          ) : (
            visible.map((s) => (
              <li
                key={s.id}
                className="px-5 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-medium text-gray-900">{s.name}</div>
                  <div className="text-xs font-mono text-gray-400">
                    {categoryName(s.categoryId)} · {s.slug}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(s)}
                    className="text-xs text-amber-600 font-medium hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(s)}
                    className="text-xs text-red-500 font-medium hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
