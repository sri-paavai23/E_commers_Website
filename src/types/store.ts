export const ORDER_STATUSES = [
  "NEW",
  "CONTACTED",
  "CONFIRMED",
  "DELIVERED",
  "CANCELLED",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface ProductImageDTO {
  url: string;
  publicId: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  imagePublicId: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  offerPrice: number | null;
  images: ProductImageDTO[];
  inStock: boolean;
  isActive: boolean;
  category: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryWithProductsDTO extends CategoryDTO {
  products: ProductDTO[];
}

export interface OrderCustomerDTO {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
}

export interface OrderItemDTO {
  product: string;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderDTO {
  id: string;
  orderNumber: string;
  customer: OrderCustomerDTO;
  note: string;
  adminNotes: string;
  items: OrderItemDTO[];
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CounterDTO {
  id: string;
  seq: number;
}
