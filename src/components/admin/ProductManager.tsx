"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import {
  deleteProductAction,
  saveProductAction,
  type ActionFeedback,
} from "@/app/admin/(panel)/actions";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import { formatPrice } from "@/lib/format";
import type { Category, Product } from "@/types/database";

const initialFeedback: ActionFeedback = { error: null, success: null };

export function ProductManager({
  products,
  categories,
}: {
  products: Product[];
  categories: Category[];
}) {
  const [editing, setEditing] = useState<Product | null>(null);
  const [saveState, saveAction, isSaving] = useActionState(
    saveProductAction,
    initialFeedback
  );
  const [deleteState, deleteAction, isDeleting] = useActionState(
    deleteProductAction,
    initialFeedback
  );

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-2xl font-bold text-zinc-900">Products</h1>
        <p className="text-sm text-zinc-500">
          Add, edit, activate/deactivate, set price and stock status, and upload photos.
        </p>
      </div>

      <form
        key={editing?.id ?? "new-product"}
        action={saveAction}
        className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-xs"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-zinc-900">
            {editing ? `Edit "${editing.name}"` : "Add Product"}
          </h2>
          {editing ? (
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
            >
              Cancel edit
            </button>
          ) : null}
        </div>

        <input type="hidden" name="id" value={editing?.id ?? ""} />

        {saveState.error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {saveState.error}
          </p>
        ) : null}
        {saveState.success ? (
          <p className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            {saveState.success}
          </p>
        ) : null}
        {deleteState.error ? (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {deleteState.error}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prod-name"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Product Name *
            </label>
            <input
              id="prod-name"
              name="name"
              type="text"
              required
              defaultValue={editing?.name ?? ""}
              placeholder="Canvas Backpack"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prod-slug"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Slug (optional)
            </label>
            <input
              id="prod-slug"
              name="slug"
              type="text"
              defaultValue={editing?.slug ?? ""}
              placeholder="canvas-backpack"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="prod-category"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Category *
            </label>
            <select
              id="prod-category"
              name="categoryId"
              required
              defaultValue={editing?.category_id ?? categories[0]?.id ?? ""}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            >
              {categories.length === 0 ? (
                <option value="">Create a category first</option>
              ) : (
                categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label
              htmlFor="prod-price"
              className="mb-1 block text-sm font-medium text-zinc-800"
            >
              Price *
            </label>
            <input
              id="prod-price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={editing ? String(editing.price) : ""}
              placeholder="49.99"
              className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="prod-desc"
            className="mb-1 block text-sm font-medium text-zinc-800"
          >
            Description
          </label>
          <textarea
            id="prod-desc"
            name="description"
            rows={3}
            defaultValue={editing?.description ?? ""}
            className="w-full rounded-xl border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="prod-image"
              className="block text-sm font-medium text-zinc-800"
            >
              {editing?.image_url
                ? "Replace Photo (JPG, PNG, WebP, max 5 MB)"
                : "Product Photo (JPG, PNG, WebP, max 5 MB)"}
            </label>
            <div className="flex items-center gap-3">
              {editing ? (
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-100">
                  {editing.image_url ? (
                    <Image
                      src={editing.image_url}
                      alt={editing.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlaceholder compact />
                  )}
                </div>
              ) : null}
              <input
                id="prod-image"
                name="image"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-xl file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-xs file:font-medium hover:file:bg-zinc-200"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-5">
            <label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
              <input
                type="checkbox"
                name="inStock"
                defaultChecked={editing ? editing.in_stock : true}
                className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
              />
              In Stock
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-zinc-800">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={editing ? editing.is_active : true}
                className="h-4 w-4 rounded border-zinc-300 accent-emerald-700"
              />
              Active on storefront
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving || categories.length === 0}
          className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-2xs transition-all duration-150 hover:bg-emerald-800 active:scale-[0.98] disabled:opacity-60"
        >
          {isSaving ? "Saving..." : editing ? "Save Changes" : "Create Product"}
        </button>
      </form>

      <div className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200/80 bg-white shadow-xs">
        {products.length === 0 ? (
          <p className="p-8 text-center text-sm text-zinc-500">
            No products created yet.
          </p>
        ) : (
          products.map((prod) => (
            <div
              key={prod.id}
              className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:bg-zinc-50/60"
            >
              <div className="flex items-center gap-3">
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                  {prod.image_url ? (
                    <Image
                      src={prod.image_url}
                      alt={prod.name}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  ) : (
                    <ImagePlaceholder compact />
                  )}
                </div>
                <div>
                  <p className="font-medium text-zinc-900">{prod.name}</p>
                  <p className="text-xs text-zinc-500">
                    {formatPrice(Number(prod.price))} &middot;{" "}
                    {categoryMap.get(prod.category_id) ?? "Category"} &middot;{" "}
                    {prod.in_stock ? "In Stock" : "Out of Stock"} &middot;{" "}
                    {prod.is_active ? "Active" : "Inactive"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(prod)}
                  className="rounded-xl border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-800 transition-all hover:bg-zinc-50 active:scale-[0.97]"
                >
                  Edit
                </button>
                <form action={deleteAction}>
                  <input type="hidden" name="id" value={prod.id} />
                  <button
                    type="submit"
                    disabled={isDeleting}
                    className="rounded-xl border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 transition-all hover:bg-red-50 active:scale-[0.97] disabled:opacity-50"
                  >
                    Delete
                  </button>
                </form>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
