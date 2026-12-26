import { Schema, model, models, type Model, type Types } from "mongoose";

export interface ProductImageSubdoc {
  url: string;
  publicId: string;
}

export interface ProductAttrs {
  name: string;
  slug: string;
  description: string;
  price: number;
  offerPrice?: number | null;
  images: ProductImageSubdoc[];
  inStock: boolean;
  isActive: boolean;
  category: Types.ObjectId;
}

export interface ProductDocument extends ProductAttrs {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const productImageSchema = new Schema<ProductImageSubdoc>(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    publicId: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: false }
);

const productSchema = new Schema<ProductDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    offerPrice: {
      type: Number,
      default: null,
      min: 0,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre("validate", function () {
  if (
    this.offerPrice !== null &&
    this.offerPrice !== undefined &&
    this.offerPrice >= this.price
  ) {
    this.invalidate("offerPrice", "Offer price must be less than regular price");
  }
});

productSchema.index({ category: 1, isActive: 1 });
productSchema.index({ name: "text" });

export const Product: Model<ProductDocument> =
  (models.Product as Model<ProductDocument> | undefined) ??
  model<ProductDocument>("Product", productSchema);
