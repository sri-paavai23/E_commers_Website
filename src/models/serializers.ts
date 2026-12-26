import type { CategoryDocument } from "@/models/Category";
import type { CounterDocument } from "@/models/Counter";
import type { OrderDocument } from "@/models/Order";
import type { ProductDocument } from "@/models/Product";
import type { CategoryDTO, CounterDTO, OrderDTO, ProductDTO } from "@/types/store";

export function serializeCategory(doc: CategoryDocument): CategoryDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    imageUrl: doc.imageUrl,
    imagePublicId: doc.imagePublicId,
    isActive: doc.isActive,
    sortOrder: doc.sortOrder,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeProduct(doc: ProductDocument): ProductDTO {
  return {
    id: doc._id.toString(),
    name: doc.name,
    slug: doc.slug,
    description: doc.description,
    price: doc.price,
    offerPrice: doc.offerPrice ?? null,
    images: doc.images.map((img) => ({
      url: img.url,
      publicId: img.publicId,
    })),
    inStock: doc.inStock,
    isActive: doc.isActive,
    category: doc.category.toString(),
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeOrder(doc: OrderDocument): OrderDTO {
  return {
    id: doc._id.toString(),
    orderNumber: doc.orderNumber,
    customer: {
      name: doc.customer.name,
      phone: doc.customer.phone,
      email: doc.customer.email,
      address: doc.customer.address,
      city: doc.customer.city,
      pincode: doc.customer.pincode,
    },
    note: doc.note,
    adminNotes: doc.adminNotes ?? "",
    items: doc.items.map((item) => ({
      product: item.product.toString(),
      name: item.name,
      price: item.price,
      quantity: item.quantity,
    })),
    totalAmount: doc.totalAmount,
    status: doc.status,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export function serializeCounter(doc: CounterDocument): CounterDTO {
  return {
    id: doc._id,
    seq: doc.seq,
  };
}
