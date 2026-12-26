"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  FolderOpen,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  CloudinaryImageUpload,
  type UploadedImageItem,
} from "@/components/admin/CloudinaryImageUpload";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { adminFetch } from "@/lib/auth/client-csrf";
import { slugify } from "@/lib/format";
import { safeImageUrlSchema, slugSchema } from "@/lib/validators/common";
import type { CategoryDTO } from "@/types/store";

export interface AdminCategoryItem extends CategoryDTO {
  productCount: number;
}

const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters")
    .max(80, "Category name must be at most 80 characters"),
  slug: slugSchema,
  description: z.string().trim().max(300, "Description must be at most 300 characters"),
  imageUrl: safeImageUrlSchema,
  imagePublicId: z.string().trim().max(250),
  sortOrder: z.coerce.number().int().min(0).max(10000),
  isActive: z.boolean(),
});

type CategoryFormFieldValues = z.input<typeof categoryFormSchema>;
type CategoryFormValues = z.infer<typeof categoryFormSchema>;

interface ApiCategoryResponse {
  ok: boolean;
  data?: {
    category?: AdminCategoryItem;
    deletedId?: string;
  };
  error?: {
    message: string;
  };
}

interface CategoriesManagerProps {
  initialCategories: AdminCategoryItem[];
}

export function CategoriesManager({ initialCategories }: CategoriesManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<AdminCategoryItem[]>(initialCategories);
  const [hasOrderChanges, setHasOrderChanges] = useState(false);
  const [isSavingOrder, setIsSavingOrder] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategoryItem | null>(
    null
  );
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCategoryItem | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");
  const [isDeleting, setIsDeleting] = useState(false);

  const form = useForm<CategoryFormFieldValues, unknown, CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      imagePublicId: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedImageUrl = useWatch({
    control: form.control,
    name: "imageUrl",
  });
  const watchedImagePublicId = useWatch({
    control: form.control,
    name: "imagePublicId",
  });
  const watchedIsActive = useWatch({
    control: form.control,
    name: "isActive",
  });

  function openCreateDialog(): void {
    setEditingCategory(null);
    setSlugManuallyEdited(false);
    const nextOrder =
      categories.length > 0 ? Math.max(...categories.map((c) => c.sortOrder)) + 1 : 1;
    form.reset({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      imagePublicId: "",
      sortOrder: nextOrder,
      isActive: true,
    });
    setFormOpen(true);
  }

  function openEditDialog(category: AdminCategoryItem): void {
    setEditingCategory(category);
    setSlugManuallyEdited(true);
    form.reset({
      name: category.name,
      slug: category.slug,
      description: category.description,
      imageUrl: category.imageUrl,
      imagePublicId: category.imagePublicId,
      sortOrder: category.sortOrder,
      isActive: category.isActive,
    });
    setFormOpen(true);
  }

  function handleNameChange(value: string): void {
    form.setValue("name", value, { shouldValidate: true });
    if (!slugManuallyEdited) {
      form.setValue("slug", slugify(value), { shouldValidate: true });
    }
  }

  function handleUploadedImageChange(images: UploadedImageItem[]): void {
    const first = images[0];
    form.setValue("imageUrl", first?.url ?? "", { shouldValidate: true });
    form.setValue("imagePublicId", first?.publicId ?? "");
  }

  async function onSubmit(values: CategoryFormValues): Promise<void> {
    const isEditing = Boolean(editingCategory);
    const endpoint = isEditing
      ? `/api/admin/categories/${editingCategory?.id}`
      : "/api/admin/categories";

    const response = await adminFetch(endpoint, {
      method: isEditing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const json = (await response.json()) as ApiCategoryResponse;
    if (!response.ok || !json.ok || !json.data?.category) {
      toast.error(json.error?.message ?? "Failed to save category");
      return;
    }

    const saved = json.data.category;
    setCategories((prev) => {
      const next = isEditing
        ? prev.map((c) => (c.id === saved.id ? saved : c))
        : [...prev, saved];
      return [...next].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
      );
    });

    toast.success(isEditing ? `Updated "${saved.name}"` : `Created "${saved.name}"`);
    setFormOpen(false);
    setHasOrderChanges(false);
    router.refresh();
  }

  async function handleToggleActive(category: AdminCategoryItem): Promise<void> {
    const nextActive = !category.isActive;
    const response = await adminFetch(`/api/admin/categories/${category.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: nextActive }),
    });

    const json = (await response.json()) as ApiCategoryResponse;
    if (!response.ok || !json.ok || !json.data?.category) {
      toast.error(json.error?.message ?? "Failed to update category status");
      return;
    }

    const updated = json.data.category;
    setCategories((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    toast.success(`${updated.name} is now ${updated.isActive ? "Active" : "Hidden"}`);
    router.refresh();
  }

  function applySequentialOrder(list: AdminCategoryItem[]): AdminCategoryItem[] {
    return list.map((item, idx) => ({
      ...item,
      sortOrder: idx + 1,
    }));
  }

  function moveCategoryByOffset(index: number, offset: -1 | 1): void {
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= categories.length) {
      return;
    }
    const copy = [...categories];
    const [moved] = copy.splice(index, 1);
    if (!moved) {
      return;
    }
    copy.splice(targetIndex, 0, moved);
    setCategories(applySequentialOrder(copy));
    setHasOrderChanges(true);
  }

  function handleDropOnRow(targetId: string): void {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      return;
    }
    const sourceIndex = categories.findIndex((c) => c.id === draggedId);
    const targetIndex = categories.findIndex((c) => c.id === targetId);
    if (sourceIndex === -1 || targetIndex === -1) {
      setDraggedId(null);
      return;
    }

    const copy = [...categories];
    const [moved] = copy.splice(sourceIndex, 1);
    if (!moved) {
      setDraggedId(null);
      return;
    }
    copy.splice(targetIndex, 0, moved);
    setCategories(applySequentialOrder(copy));
    setHasOrderChanges(true);
    setDraggedId(null);
  }

  function handleInlineSortInput(categoryId: string, rawValue: string): void {
    const parsed = Number.parseInt(rawValue, 10);
    const safeOrder = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, sortOrder: safeOrder } : c))
    );
    setHasOrderChanges(true);
  }

  async function handleSaveOrder(): Promise<void> {
    setIsSavingOrder(true);
    try {
      const response = await adminFetch("/api/admin/categories/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: categories.map((c) => ({
            id: c.id,
            sortOrder: c.sortOrder,
          })),
        }),
      });

      const json = (await response.json()) as {
        ok: boolean;
        error?: { message: string };
      };
      if (!response.ok || !json.ok) {
        toast.error(json.error?.message ?? "Failed to save category order");
        return;
      }

      setCategories((prev) =>
        [...prev].sort(
          (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
        )
      );
      setHasOrderChanges(false);
      toast.success("Category order updated");
      router.refresh();
    } finally {
      setIsSavingOrder(false);
    }
  }

  function openDeleteDialog(category: AdminCategoryItem): void {
    setDeleteTarget(category);
    const otherCategories = categories.filter((c) => c.id !== category.id);
    setReassignTargetId(otherCategories[0]?.id ?? "");
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }

    if (deleteTarget.productCount > 0 && !reassignTargetId) {
      toast.error("Select another category to reassign products first");
      return;
    }

    setIsDeleting(true);
    try {
      const url =
        deleteTarget.productCount > 0
          ? `/api/admin/categories/${deleteTarget.id}?reassignTo=${encodeURIComponent(reassignTargetId)}`
          : `/api/admin/categories/${deleteTarget.id}`;

      const response = await adminFetch(url, { method: "DELETE" });
      const json = (await response.json()) as ApiCategoryResponse;

      if (!response.ok || !json.ok) {
        toast.error(json.error?.message ?? "Failed to delete category");
        return;
      }

      const deletedCount = deleteTarget.productCount;
      setCategories((prev) =>
        prev
          .filter((c) => c.id !== deleteTarget.id)
          .map((c) =>
            c.id === reassignTargetId
              ? { ...c, productCount: c.productCount + deletedCount }
              : c
          )
      );
      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  const otherCategoriesForReassign = deleteTarget
    ? categories.filter((c) => c.id !== deleteTarget.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Drag rows or edit order numbers to control storefront display order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasOrderChanges && (
            <Button
              type="button"
              variant="secondary"
              disabled={isSavingOrder}
              onClick={handleSaveOrder}
              className="gap-1.5 rounded-full"
            >
              {isSavingOrder ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="size-4" aria-hidden="true" />
              )}
              <span>Save Order</span>
            </Button>
          )}
          <Button
            type="button"
            onClick={openCreateDialog}
            className="gap-1.5 rounded-full"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Add Category</span>
          </Button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-36">Order</TableHead>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={6}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  No categories yet. Click &ldquo;Add Category&rdquo; to create your
                  first collection.
                </TableCell>
              </TableRow>
            ) : (
              categories.map((category, index) => (
                <TableRow
                  key={category.id}
                  draggable
                  onDragStart={() => setDraggedId(category.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnRow(category.id)}
                  onDragEnd={() => setDraggedId(null)}
                  className={draggedId === category.id ? "bg-muted/60 opacity-60" : ""}
                >
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="cursor-grab text-muted-foreground active:cursor-grabbing"
                        title="Drag to reorder"
                      >
                        <GripVertical className="size-4" aria-hidden="true" />
                      </span>
                      <Input
                        type="number"
                        min={0}
                        max={10000}
                        aria-label={`Sort order for ${category.name}`}
                        value={category.sortOrder}
                        onChange={(e) =>
                          handleInlineSortInput(category.id, e.target.value)
                        }
                        className="h-8 w-16 px-2 text-center font-mono text-xs"
                      />
                      <div className="flex flex-col">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={index === 0}
                          aria-label={`Move ${category.name} up`}
                          onClick={() => moveCategoryByOffset(index, -1)}
                        >
                          <ArrowUp className="size-3" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={index === categories.length - 1}
                          aria-label={`Move ${category.name} down`}
                          onClick={() => moveCategoryByOffset(index, 1)}
                        >
                          <ArrowDown className="size-3" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="relative size-12 overflow-hidden rounded-lg border border-border bg-muted">
                      {category.imageUrl ? (
                        <Image
                          src={category.imageUrl}
                          alt={category.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <FolderOpen
                            className="size-4 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                      )}
                    </div>
                  </TableCell>

                  <TableCell>
                    <div className="space-y-0.5">
                      <p className="font-medium text-foreground">{category.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">
                        /{category.slug}
                      </p>
                    </div>
                  </TableCell>

                  <TableCell>
                    <Badge variant="secondary">
                      {category.productCount}{" "}
                      {category.productCount === 1 ? "item" : "items"}
                    </Badge>
                  </TableCell>

                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={category.isActive}
                        aria-label={`Toggle ${category.name} active status`}
                        onCheckedChange={() => handleToggleActive(category)}
                      />
                      <Badge variant={category.isActive ? "default" : "outline"}>
                        {category.isActive ? "Active" : "Hidden"}
                      </Badge>
                    </div>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => openEditDialog(category)}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${category.name}`}
                        onClick={() => openDeleteDialog(category)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add / Edit Category Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {editingCategory ? "Edit Category" : "Add Category"}
            </DialogTitle>
            <DialogDescription>
              Categories appear on the storefront home page ordered by sort order.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Name *</Label>
              <Input
                id="cat-name"
                value={watchedName}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Everyday Carry"
                aria-invalid={Boolean(form.formState.errors.name)}
              />
              {form.formState.errors.name && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-slug">Slug *</Label>
              <Input
                id="cat-slug"
                value={watchedSlug}
                onChange={(e) => {
                  setSlugManuallyEdited(true);
                  form.setValue("slug", e.target.value, {
                    shouldValidate: true,
                  });
                }}
                placeholder="everyday-carry"
                className="font-mono text-sm"
                aria-invalid={Boolean(form.formState.errors.slug)}
              />
              <p className="text-xs text-muted-foreground">
                Auto-generated from name. Collisions are resolved automatically.
              </p>
              {form.formState.errors.slug && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.slug.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <Textarea
                id="cat-desc"
                rows={2}
                placeholder="Short collection summary..."
                {...form.register("description")}
              />
              {form.formState.errors.description && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.description.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Category Image</Label>
              <CloudinaryImageUpload
                folder="categories"
                multiple={false}
                value={
                  watchedImageUrl
                    ? [
                        {
                          url: watchedImageUrl,
                          publicId: watchedImagePublicId ?? "",
                        },
                      ]
                    : []
                }
                onChange={handleUploadedImageChange}
              />
              {form.formState.errors.imageUrl && (
                <p role="alert" className="text-xs text-destructive">
                  {form.formState.errors.imageUrl.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="cat-order">Sort Order</Label>
                <Input
                  id="cat-order"
                  type="number"
                  min={0}
                  max={10000}
                  {...form.register("sortOrder")}
                />
              </div>

              <div className="flex flex-col justify-end space-y-2 pb-1">
                <Label htmlFor="cat-active">Active on Storefront</Label>
                <div className="flex items-center gap-2">
                  <Switch
                    id="cat-active"
                    checked={watchedIsActive}
                    onCheckedChange={(checked) => form.setValue("isActive", checked)}
                  />
                  <span className="text-sm text-muted-foreground">
                    {watchedIsActive ? "Visible" : "Hidden"}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}
                className="gap-1.5"
              >
                {form.formState.isSubmitting && (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                )}
                <span>{editingCategory ? "Save Changes" : "Create Category"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Category Confirmation / Reassignment Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-heading text-lg">
              <AlertTriangle className="size-5 text-destructive" aria-hidden="true" />
              <span>Delete Category</span>
            </DialogTitle>
            <DialogDescription>
              {deleteTarget && deleteTarget.productCount > 0
                ? `"${deleteTarget.name}" currently contains ${deleteTarget.productCount} product(s). Direct deletion is blocked unless you reassign those products to another category.`
                : `Are you sure you want to delete "${deleteTarget?.name}"? Its uploaded Cloudinary image will also be removed.`}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget && deleteTarget.productCount > 0 && (
            <div className="space-y-2 py-2">
              {otherCategoriesForReassign.length === 0 ? (
                <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  No other category exists to reassign these products to. Create another
                  category first or delete the products individually.
                </p>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="reassign-category">
                    Reassign {deleteTarget.productCount} product(s) to:
                  </Label>
                  <Select
                    value={reassignTargetId}
                    onValueChange={(val) => {
                      if (val) setReassignTargetId(val);
                    }}
                  >
                    <SelectTrigger id="reassign-category" className="w-full">
                      <SelectValue>
                        {otherCategoriesForReassign.find(
                          (c) => c.id === reassignTargetId
                        )?.name ?? "Select category"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {otherCategoriesForReassign.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                isDeleting ||
                (Boolean(deleteTarget && deleteTarget.productCount > 0) &&
                  !reassignTargetId)
              }
              onClick={handleConfirmDelete}
              className="gap-1.5"
            >
              {isDeleting && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {deleteTarget && deleteTarget.productCount > 0
                  ? "Reassign & Delete"
                  : "Delete Category"}
              </span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
