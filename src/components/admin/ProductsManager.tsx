"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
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
import { formatPrice, slugify } from "@/lib/format";
import {
  moneyAmountSchema,
  objectIdSchema,
  productImageSchema,
  slugSchema,
} from "@/lib/validators/common";
import type { CategoryDTO, ProductDTO } from "@/types/store";

export interface AdminProductItem extends ProductDTO {
  categoryName: string;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const optionalOfferPriceSchema = z.preprocess((val) => {
  if (val === "" || val === null || val === undefined) {
    return null;
  }
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
}, moneyAmountSchema.nullable());

const productFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Product name must be at least 2 characters")
      .max(120, "Product name must be at most 120 characters"),
    slug: slugSchema,
    description: z
      .string()
      .trim()
      .min(1, "Description is required")
      .max(2000, "Description must be at most 2000 characters"),
    price: z.coerce.number().pipe(moneyAmountSchema),
    offerPrice: optionalOfferPriceSchema,
    category: objectIdSchema,
    images: z.array(productImageSchema).max(8, "A product can have at most 8 images"),
    inStock: z.boolean(),
    isActive: z.boolean(),
  })
  .refine((data) => data.offerPrice === null || data.offerPrice < data.price, {
    message: "Offer price must be less than regular price",
    path: ["offerPrice"],
  });

type ProductFormFieldValues = z.input<typeof productFormSchema>;
type ProductFormValues = z.infer<typeof productFormSchema>;

interface ProductsApiResponse {
  ok: boolean;
  data?: {
    products?: AdminProductItem[];
    pagination?: PaginationInfo;
    product?: AdminProductItem;
    deletedId?: string;
  };
  error?: {
    message: string;
  };
}

interface ProductsManagerProps {
  initialProducts: AdminProductItem[];
  initialPagination: PaginationInfo;
  categories: CategoryDTO[];
}

export function ProductsManager({
  initialProducts,
  initialPagination,
  categories,
}: ProductsManagerProps) {
  const router = useRouter();
  const [products, setProducts] = useState<AdminProductItem[]>(initialProducts);
  const [pagination, setPagination] = useState<PaginationInfo>(initialPagination);

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [isLoadingList, setIsLoadingList] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<AdminProductItem | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminProductItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const isFirstRender = useRef(true);

  const form = useForm<ProductFormFieldValues, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      price: 0,
      offerPrice: "",
      category: categories[0]?.id ?? "",
      images: [],
      inStock: true,
      isActive: true,
    },
  });

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedSlug = useWatch({ control: form.control, name: "slug" });
  const watchedImages = useWatch({ control: form.control, name: "images" });
  const watchedCategory = useWatch({
    control: form.control,
    name: "category",
  });
  const watchedInStock = useWatch({ control: form.control, name: "inStock" });
  const watchedIsActive = useWatch({
    control: form.control,
    name: "isActive",
  });

  const fetchProducts = useCallback(
    async (nextQ: string, nextCat: string, nextPage: number): Promise<void> => {
      setIsLoadingList(true);
      try {
        const params = new URLSearchParams({
          page: String(nextPage),
          limit: "10",
        });
        if (nextQ.trim()) {
          params.set("q", nextQ.trim());
        }
        if (nextCat && nextCat !== "all") {
          params.set("category", nextCat);
        }

        const res = await adminFetch(`/api/admin/products?${params.toString()}`);
        const json = (await res.json()) as ProductsApiResponse;
        if (res.ok && json.ok && json.data?.products && json.data.pagination) {
          setProducts(json.data.products);
          setPagination(json.data.pagination);
        }
      } catch {
        toast.error("Failed to refresh products list");
      } finally {
        setIsLoadingList(false);
      }
    },
    []
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void fetchProducts(searchQuery, categoryFilter, page);
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery, categoryFilter, page, fetchProducts]);

  function openCreateDialog(): void {
    if (categories.length === 0) {
      toast.error("Create at least one category before adding products.");
      return;
    }

    setEditingProduct(null);
    setSlugManuallyEdited(false);
    form.reset({
      name: "",
      slug: "",
      description: "",
      price: 0,
      offerPrice: "",
      category: categories[0]?.id ?? "",
      images: [],
      inStock: true,
      isActive: true,
    });
    setFormOpen(true);
  }

  function openEditDialog(product: AdminProductItem): void {
    setEditingProduct(product);
    setSlugManuallyEdited(true);
    form.reset({
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      offerPrice: product.offerPrice ?? "",
      category: product.category,
      images: product.images,
      inStock: product.inStock,
      isActive: product.isActive,
    });
    setFormOpen(true);
  }

  function handleNameChange(value: string): void {
    form.setValue("name", value, { shouldValidate: true });
    if (!slugManuallyEdited) {
      form.setValue("slug", slugify(value), { shouldValidate: true });
    }
  }

  function handleImagesChange(nextImages: UploadedImageItem[]): void {
    form.setValue("images", nextImages, { shouldValidate: true });
  }

  async function onSubmit(values: ProductFormValues): Promise<void> {
    const isEditing = Boolean(editingProduct);
    const endpoint = isEditing
      ? `/api/admin/products/${editingProduct?.id}`
      : "/api/admin/products";

    const response = await adminFetch(endpoint, {
      method: isEditing ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    const json = (await response.json()) as ProductsApiResponse;
    if (!response.ok || !json.ok || !json.data?.product) {
      toast.error(json.error?.message ?? "Failed to save product");
      return;
    }

    const saved = json.data.product;
    toast.success(isEditing ? `Updated "${saved.name}"` : `Created "${saved.name}"`);
    setFormOpen(false);
    await fetchProducts(searchQuery, categoryFilter, page);
    router.refresh();
  }

  async function handleQuickToggle(
    product: AdminProductItem,
    field: "inStock" | "isActive"
  ): Promise<void> {
    const nextValue = !product[field];
    const response = await adminFetch(`/api/admin/products/${product.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [field]: nextValue }),
    });

    const json = (await response.json()) as ProductsApiResponse;
    if (!response.ok || !json.ok || !json.data?.product) {
      toast.error(json.error?.message ?? "Failed to update product");
      return;
    }

    const updated = json.data.product;
    setProducts((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    toast.success(
      field === "inStock"
        ? `${updated.name} marked ${updated.inStock ? "In Stock" : "Out of Stock"}`
        : `${updated.name} is now ${updated.isActive ? "Active" : "Hidden"}`
    );
    router.refresh();
  }

  async function handleConfirmDelete(): Promise<void> {
    if (!deleteTarget) {
      return;
    }

    setIsDeleting(true);
    try {
      const response = await adminFetch(`/api/admin/products/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = (await response.json()) as ProductsApiResponse;
      if (!response.ok || !json.ok) {
        toast.error(json.error?.message ?? "Failed to delete product");
        return;
      }

      toast.success(`Deleted "${deleteTarget.name}"`);
      setDeleteTarget(null);
      await fetchProducts(searchQuery, categoryFilter, page);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  const categoryFilterLabel =
    categoryFilter === "all"
      ? "All Categories"
      : (categories.find((c) => c.id === categoryFilter)?.name ?? "All Categories");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Products
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage catalog items, pricing, offers, stock, and product images.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="gap-1.5 rounded-full"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Add Product</span>
        </Button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search products by name or slug..."
            aria-label="Search products"
            className="pr-9 pl-9"
          />
          {searchQuery && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              aria-label="Clear search"
              onClick={() => {
                setSearchQuery("");
                setPage(1);
              }}
              className="absolute top-1/2 right-2 -translate-y-1/2"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Select
            value={categoryFilter}
            onValueChange={(val) => {
              if (val) {
                setCategoryFilter(val);
                setPage(1);
              }
            }}
          >
            <SelectTrigger
              aria-label="Filter by category"
              className="w-48 bg-background"
            >
              <SelectValue>{categoryFilterLabel}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isLoadingList && (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              aria-label="Loading products"
            />
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">Image</TableHead>
              <TableHead>Product</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Stock</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-12 text-center text-sm text-muted-foreground"
                >
                  {searchQuery || categoryFilter !== "all"
                    ? "No products match your search or filter."
                    : 'No products yet. Click "Add Product" to create one.'}
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                const thumb = product.images[0]?.url ?? "";
                const hasOffer =
                  product.offerPrice !== null && product.offerPrice < product.price;

                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="relative size-12 overflow-hidden rounded-lg border border-border bg-muted">
                        {thumb ? (
                          <Image
                            src={thumb}
                            alt={product.name}
                            fill
                            sizes="48px"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <ImageOff
                              className="size-4 text-muted-foreground"
                              aria-hidden="true"
                            />
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="max-w-xs space-y-0.5">
                        <p className="truncate font-medium text-foreground">
                          {product.name}
                        </p>
                        <p className="truncate font-mono text-xs text-muted-foreground">
                          /product/{product.slug}
                        </p>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge variant="secondary">{product.categoryName}</Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex flex-col">
                        {hasOffer && product.offerPrice !== null ? (
                          <>
                            <span className="font-medium text-primary">
                              {formatPrice(product.offerPrice)}
                            </span>
                            <span className="text-xs text-muted-foreground line-through">
                              {formatPrice(product.price)}
                            </span>
                          </>
                        ) : (
                          <span className="font-medium text-foreground">
                            {formatPrice(product.price)}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={product.inStock}
                          aria-label={`Toggle stock for ${product.name}`}
                          onCheckedChange={() => handleQuickToggle(product, "inStock")}
                        />
                        <Badge variant={product.inStock ? "secondary" : "destructive"}>
                          {product.inStock ? "In Stock" : "Out"}
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={product.isActive}
                          aria-label={`Toggle active status for ${product.name}`}
                          onCheckedChange={() => handleQuickToggle(product, "isActive")}
                        />
                        <Badge variant={product.isActive ? "default" : "outline"}>
                          {product.isActive ? "Active" : "Hidden"}
                        </Badge>
                      </div>
                    </TableCell>

                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Edit ${product.name}`}
                          onClick={() => openEditDialog(product)}
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${product.name}`}
                          onClick={() => setDeleteTarget(product)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
          {pagination.total === 1 ? "product" : "products"})
        </p>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pagination.page <= 1 || isLoadingList}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="gap-1"
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span>Previous</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={pagination.page >= pagination.totalPages || isLoadingList}
            onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
            className="gap-1"
          >
            <span>Next</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {/* Add / Edit Product Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">
              {editingProduct ? "Edit Product" : "Add Product"}
            </DialogTitle>
            <DialogDescription>
              Offer price is optional and must be strictly less than regular price.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-name">Product Name *</Label>
                <Input
                  id="prod-name"
                  value={watchedName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Canvas Commuter Backpack"
                  aria-invalid={Boolean(form.formState.errors.name)}
                />
                {form.formState.errors.name && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-slug">Slug *</Label>
                <Input
                  id="prod-slug"
                  value={watchedSlug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    form.setValue("slug", e.target.value, {
                      shouldValidate: true,
                    });
                  }}
                  placeholder="canvas-commuter-backpack"
                  className="font-mono text-sm"
                  aria-invalid={Boolean(form.formState.errors.slug)}
                />
                {form.formState.errors.slug && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.slug.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-category">Category *</Label>
                <Select
                  value={watchedCategory}
                  onValueChange={(val) => {
                    if (val) {
                      form.setValue("category", val, { shouldValidate: true });
                    }
                  }}
                >
                  <SelectTrigger id="prod-category" className="w-full">
                    <SelectValue>
                      {categories.find((c) => c.id === watchedCategory)?.name ??
                        "Select category"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.category && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.category.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-price">Regular Price *</Label>
                <Input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min={0}
                  aria-invalid={Boolean(form.formState.errors.price)}
                  {...form.register("price")}
                />
                {form.formState.errors.price && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.price.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="prod-offer-price">Offer Price (Optional)</Label>
                <Input
                  id="prod-offer-price"
                  type="number"
                  step="0.01"
                  min={0}
                  placeholder="Leave blank for no offer"
                  aria-invalid={Boolean(form.formState.errors.offerPrice)}
                  {...form.register("offerPrice")}
                />
                {form.formState.errors.offerPrice && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.offerPrice.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="prod-desc">Description *</Label>
                <Textarea
                  id="prod-desc"
                  rows={3}
                  placeholder="Describe materials, sizing, and key features..."
                  aria-invalid={Boolean(form.formState.errors.description)}
                  {...form.register("description")}
                />
                {form.formState.errors.description && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.description.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Product Images</Label>
                <CloudinaryImageUpload
                  folder="products"
                  multiple={true}
                  maxImages={8}
                  value={watchedImages.map((img) => ({
                    url: img.url,
                    publicId: img.publicId ?? "",
                  }))}
                  onChange={handleImagesChange}
                />
                {form.formState.errors.images && (
                  <p role="alert" className="text-xs text-destructive">
                    {form.formState.errors.images.message}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
                <div>
                  <Label htmlFor="prod-stock">In Stock</Label>
                  <p className="text-xs text-muted-foreground">
                    Allow customers to add to cart
                  </p>
                </div>
                <Switch
                  id="prod-stock"
                  checked={watchedInStock}
                  onCheckedChange={(checked) => form.setValue("inStock", checked)}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
                <div>
                  <Label htmlFor="prod-active">Active</Label>
                  <p className="text-xs text-muted-foreground">
                    Visible on public storefront
                  </p>
                </div>
                <Switch
                  id="prod-active"
                  checked={watchedIsActive}
                  onCheckedChange={(checked) => form.setValue("isActive", checked)}
                />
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
                <span>{editingProduct ? "Save Changes" : "Create Product"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Product Confirmation Dialog */}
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
              <span>Delete Product</span>
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{deleteTarget?.name}
              &rdquo;? This will also delete its uploaded Cloudinary images and cannot
              be undone.
            </DialogDescription>
          </DialogHeader>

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
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="gap-1.5"
            >
              {isDeleting && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              <span>Delete Product</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
