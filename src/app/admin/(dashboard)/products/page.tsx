import {
  ProductsManager,
  type AdminProductItem,
} from "@/components/admin/ProductsManager";
import { requireAdminPageSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeCategory, serializeProduct } from "@/models/serializers";

const INITIAL_LIMIT = 10;

export default async function AdminProductsPage() {
  await requireAdminPageSession();
  await connectToDatabase();

  const [categories, products, totalProducts] = await Promise.all([
    Category.find({}).sort({ sortOrder: 1, name: 1 }).exec(),
    Product.find({}).sort({ createdAt: -1 }).limit(INITIAL_LIMIT).exec(),
    Product.countDocuments({}),
  ]);

  const serializedCategories = categories.map(serializeCategory);
  const categoryNameMap = new Map(serializedCategories.map((c) => [c.id, c.name]));

  const initialProducts: AdminProductItem[] = products.map((doc) => {
    const dto = serializeProduct(doc);
    return {
      ...dto,
      categoryName: categoryNameMap.get(dto.category) ?? "Unknown",
    };
  });

  return (
    <ProductsManager
      initialProducts={initialProducts}
      initialPagination={{
        page: 1,
        limit: INITIAL_LIMIT,
        total: totalProducts,
        totalPages: Math.max(1, Math.ceil(totalProducts / INITIAL_LIMIT)),
      }}
      categories={serializedCategories}
    />
  );
}
