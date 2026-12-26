import {
  CategoriesManager,
  type AdminCategoryItem,
} from "@/components/admin/CategoriesManager";
import { requireAdminPageSession } from "@/lib/auth/guard";
import { connectToDatabase } from "@/lib/db";
import { Category } from "@/models/Category";
import { Product } from "@/models/Product";
import { serializeCategory } from "@/models/serializers";

export default async function AdminCategoriesPage() {
  await requireAdminPageSession();
  await connectToDatabase();

  const [categories, counts] = await Promise.all([
    Category.find({}).sort({ sortOrder: 1, name: 1 }).exec(),
    Product.aggregate<{ _id: string; count: number }>([
      { $group: { _id: { $toString: "$category" }, count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((c) => [c._id, c.count]));
  const initialCategories: AdminCategoryItem[] = categories.map((doc) => {
    const dto = serializeCategory(doc);
    return {
      ...dto,
      productCount: countMap.get(dto.id) ?? 0,
    };
  });

  return <CategoriesManager initialCategories={initialCategories} />;
}
