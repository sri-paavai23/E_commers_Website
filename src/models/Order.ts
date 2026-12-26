import { Schema, model, models, type Model, type Types } from "mongoose";
import { ORDER_STATUSES, type OrderStatus } from "@/types/store";

export interface OrderCustomerSubdoc {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  pincode: string;
}

export interface OrderItemSubdoc {
  product: Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
}

export interface OrderAttrs {
  orderNumber: string;
  customer: OrderCustomerSubdoc;
  note: string;
  adminNotes: string;
  items: OrderItemSubdoc[];
  totalAmount: number;
  status: OrderStatus;
  idempotencyKey?: string;
}

export interface OrderDocument extends OrderAttrs {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const orderCustomerSchema = new Schema<OrderCustomerSubdoc>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    phone: { type: String, required: true, trim: true, maxlength: 20 },
    email: { type: String, default: "", trim: true, lowercase: true },
    address: { type: String, required: true, trim: true, maxlength: 250 },
    city: { type: String, required: true, trim: true, maxlength: 80 },
    pincode: { type: String, required: true, trim: true, maxlength: 15 },
  },
  { _id: false }
);

const orderItemSchema = new Schema<OrderItemSubdoc>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new Schema<OrderDocument>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    customer: {
      type: orderCustomerSchema,
      required: true,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    adminNotes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: OrderItemSubdoc[]) => items.length > 0,
        message: "Order must contain at least one item",
      },
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: "NEW",
      required: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ "customer.phone": 1 });
orderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });

export const Order: Model<OrderDocument> =
  (models.Order as Model<OrderDocument> | undefined) ??
  model<OrderDocument>("Order", orderSchema);
