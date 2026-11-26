import mongoose, { Schema, models, model } from "mongoose";
import type { MediaItem, ProductStatus, SeoFields } from "@/types";

export interface IProductVariant {
  _id: mongoose.Types.ObjectId;
  name: string;
  sku?: string;
  color?: string;
  colorHex?: string;
  material?: string;
  size?: string;
  price?: number;
  compareAtPrice?: number;
  stock: number;
  image?: string;
}

export interface IProduct {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  sku?: string;
  supplier?: string;
  barcode?: string;
  description: string;
  shortDescription?: string;
  price: number;
  compareAtPrice?: number;
  cost?: number;
  stock: number;
  lowStockLimit: number;
  status: ProductStatus;
  media: MediaItem[];
  variants: IProductVariant[];
  /** Storefront category slug (see PRODUCT_CATEGORIES). */
  category: string;
  materials: string[];
  colors: string[];
  /**
   * Apparel / general size variants (Extra Small–Extra Large).
   * Separate from ring sizes managed via ProductSizes.
   */
  sizeOptions: string[];
  /** Optional band widths (e.g. 4mm / 6mm / 8mm) with per-width images */
  widthVariants: Array<{ width: string; image?: string }>;
  sizes: string[];
  dimensions?: string;
  weight?: string;
  careInstructions?: string;
  shippingDetails?: string;
  categories: mongoose.Types.ObjectId[];
  collections: mongoose.Types.ObjectId[];
  tags: string[];
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isComingSoon: boolean;
  isOnSale: boolean;
  /** Show first on the Shop page (default sort). */
  pinToShopTop: boolean;
  /** Standard shipping is free when this product is in the cart (no order minimum). */
  freeShipping: boolean;
  /** Standard shipping is a flat $3.99 when this product is in the cart. */
  reducedShipping: boolean;
  /** Bundle deals e.g. 4 items for $10 (leftover units use unit price). */
  quantityPriceBreaks: Array<{ quantity: number; price: number }>;
  /** Customer must pick an exact volume tier (no single-unit qty). */
  bundleOnlyPricing: boolean;
  relatedProducts: mongoose.Types.ObjectId[];
  seo: SeoFields;
  publishedAt?: Date;
  scheduledAt?: Date;
  salesCount: number;
  averageRating: number;
  reviewCount: number;
  archivedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MediaSchema = new Schema(
  {
    url: { type: String, required: true },
    publicId: String,
    alt: String,
    type: { type: String, enum: ["image", "video"], default: "image" },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: false }
);

const VariantSchema = new Schema(
  {
    name: { type: String, required: true },
    sku: String,
    color: String,
    colorHex: String,
    material: String,
    size: String,
    price: Number,
    compareAtPrice: Number,
    stock: { type: Number, default: 0 },
    image: String,
  },
  { _id: true }
);

const WidthVariantSchema = new Schema(
  {
    width: { type: String, required: true },
    image: String,
  },
  { _id: false }
);

const QuantityPriceBreakSchema = new Schema(
  {
    quantity: { type: Number, required: true, min: 2 },
    price: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true, index: true },
    sku: { type: String, index: true },
    supplier: { type: String, index: true },
    barcode: String,
    description: { type: String, required: true },
    shortDescription: String,
    price: { type: Number, required: true, min: 0 },
    compareAtPrice: Number,
    cost: Number,
    stock: { type: Number, default: 0 },
    lowStockLimit: { type: Number, default: 5 },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
      index: true,
    },
    media: [MediaSchema],
    variants: [VariantSchema],
    category: {
      type: String,
      enum: [
        "rings",
        "bracelets",
        "earrings",
        "necklaces",
        "accessories",
        "for-him",
        "for-pets",
      ],
      default: "rings",
      index: true,
    },
    materials: [String],
    colors: [String],
    sizeOptions: [String],
    widthVariants: { type: [WidthVariantSchema], default: [] },
    sizes: [String],
    dimensions: String,
    weight: String,
    careInstructions: String,
    shippingDetails: String,
    categories: [{ type: Schema.Types.ObjectId, ref: "Category" }],
    collections: [{ type: Schema.Types.ObjectId, ref: "Collection" }],
    tags: [String],
    isFeatured: { type: Boolean, default: false },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isComingSoon: { type: Boolean, default: false },
    isOnSale: { type: Boolean, default: false },
    pinToShopTop: { type: Boolean, default: false, index: true },
    freeShipping: { type: Boolean, default: false },
    reducedShipping: { type: Boolean, default: false },
    quantityPriceBreaks: {
      type: [QuantityPriceBreakSchema],
      default: [],
    },
    bundleOnlyPricing: { type: Boolean, default: false },
    relatedProducts: [{ type: Schema.Types.ObjectId, ref: "Product" }],
    seo: {
      title: String,
      description: String,
      keywords: [String],
      ogImage: String,
      noIndex: Boolean,
    },
    publishedAt: Date,
    scheduledAt: Date,
    salesCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    archivedAt: Date,
  },
  { timestamps: true }
);

ProductSchema.index({ name: "text", description: "text", tags: "text" });
ProductSchema.index({ price: 1, status: 1 });
ProductSchema.index({ isBestSeller: 1, isNewArrival: 1, isComingSoon: 1 });

// Re-register after schema changes (Next.js HMR keeps stale models without new fields)
if (models.Product) {
  delete models.Product;
}

export const Product = model<IProduct>("Product", ProductSchema);
