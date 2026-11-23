"use client";

import { errorMessage } from "@/lib/api";

import { FormEvent, useCallback, useEffect, useState } from "react";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  slugify,
  updateCategory,
  type Category,
} from "@/lib/products";
import { useToast } from "@/lib/toast";
import { Skeleton } from "@/components/Skeleton";
import SubcategoriesManager from "@/components/admin/SubcategoriesManager";

export default function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const { success, error: toastError } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setCategories(await fetchCategories());
    } catch (e) {
      toastError(errorMessage(e, "Failed to load categories"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // first load runs after mount (state is only set from the async callback)
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const reset = () => {
    setName("");
    setSlug("");
    setEditing(null);
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await updateCategory(editing.id, {
          name: name.trim(),
          slug: slug.trim(),
        });
        success("Category updated");
      } else {
        await createCategory({ name: name.trim(), slug: slug.trim() });
        success("Category created");
      }
      reset();
      await load();
    } catch (err) {
      toastError(errorMessage(err, "Save failed"));
    } finally {
      setSaving(false);
    }
  };

  const onEdit = (c: Category) => {
    setEditing(c);
    setName(c.name);
    setSlug(c.slug);
  };

  const onDelete = async (c: Category) => {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    try {
      await deleteCategory(c.id);
      success("Category deleted");
      await load();
    } catch (err) {
      toastError(errorMessage(err, "Delete failed"));
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex justify-between items-center">
        <h2 className="font-bold text-lg text-gray-900">Categories</h2>
        <button
          type="button"
          onClick={load}
          className="text-sm text-amber-600 font-medium hover:underline"
        >
          Refresh
        </button>
      </div>

      <form
        onSubmit={onSubmit}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-sm"
      >
        <h3 className="font-semibold text-gray-800 text-sm">
          {editing ? "Edit category" : "Add category"}
        </h3>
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

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : (
        <ul className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100 shadow-sm">
          {categories.length === 0 ? (
            <li className="px-5 py-8 text-center text-gray-400 text-sm">
              No categories yet
            </li>
          ) : (
            categories.map((c) => (
              <li
                key={c.id}
                className="px-5 py-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="font-medium text-gray-900">{c.name}</div>
                  <div className="text-xs font-mono text-gray-400">{c.slug}</div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onEdit(c)}
                    className="text-xs text-amber-600 font-medium hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(c)}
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

      <SubcategoriesManager />
    </div>
  );
}