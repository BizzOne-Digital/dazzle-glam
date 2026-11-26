import type { DemoProduct } from "@/lib/data/demo";
import type { WidthVariant } from "@/lib/productSizes";
import { isProductCategory } from "@/lib/productSizes";
import type { ProductVariantPlain } from "@/lib/productVariants";
import { MAX_PRODUCT_IMAGES } from "@/config/site";
import {
  effectiveQuantityPriceBreaks,
  matchesFundraisingProduct,
  productPinsToShopTop,
  productQualifiesForFreeShipping,
  productUsesBundleOnlyPricing,
} from "@/lib/products/promotions";
import { normalizeQuantityPriceBreaks } from "@/lib/pricing/quantityBreaks";

export type MongoProductLike = {
  _id: { toString(): string } | string;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  price: number;
  stock: number;
  category?: string;
  materials?: string[];
  colors?: string[];
  sizeOptions?: string[];
  variants?: Array<{
    _id?: { toString(): string } | string;
    name?: string;
    color?: string;
    size?: string;
    stock?: number;
    sku?: string;
    image?: string;
  }>;
  widthVariants?: WidthVariant[];
  sizes?: string[];
  media?: Array<{ url: string; sortOrder?: number }>;
  careInstructions?: string;
  dimensions?: string;
  isFeatured?: boolean;
  isBestSeller?: boolean;
  isNewArrival?: boolean;
  isComingSoon?: boolean;
  isOnSale?: boolean;
  pinToShopTop?: boolean;
  freeShipping?: boolean;
  reducedShipping?: boolean;
  quantityPriceBreaks?: Array<{ quantity: number; price: number }>;
  bundleOnlyPricing?: boolean;
  compareAtPrice?: number;
  sku?: string;
  supplier?: string;
  status?: string;
};

function mapVariants(
  variants: MongoProductLike["variants"]
): ProductVariantPlain[] {
  return (variants || []).map((variant) => ({
    id:
      variant._id !== undefined
        ? typeof variant._id === "string"
          ? variant._id
          : variant._id.toString()
        : undefined,
    name: variant.name || `${variant.color || ""} / ${variant.size || ""}`.trim(),
    color: variant.color,
    size: variant.size,
    stock: Math.max(0, Number(variant.stock ?? 0)),
    sku: variant.sku,
    image: variant.image,
  }));
}

export function mapMongoProduct(p: MongoProductLike): DemoProduct {
  const images = [...(p.media || [])]
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((m) => m.url)
    .filter(Boolean);

  const sale = !!p.isOnSale && (p.compareAtPrice || 0) > p.price;

  return {
    id: typeof p._id === "string" ? p._id : p._id.toString(),
    name: p.name,
    slug: p.slug,
    description: p.description,
    shortDescription: p.shortDescription || p.description.slice(0, 120),
    price: p.price,
    stock: p.stock,
    category:
      p.category && isProductCategory(p.category) ? p.category : "rings",
    materials: p.materials || [],
    colors: p.colors || [],
    sizeOptions: p.sizeOptions || [],
    variants: mapVariants(p.variants),
    widthVariants: (p.widthVariants || []).map((w) => ({
      width: w.width,
      image: w.image || undefined,
    })),
    sizes: p.sizes || [],
    images: images.length
      ? images.slice(0, MAX_PRODUCT_IMAGES)
      : ["/images/products/placeholder.png"],
    isFeatured:
      !!p.isFeatured ||
      matchesFundraisingProduct({
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        materials: p.materials,
      }),
    isBestSeller: !!p.isBestSeller,
    isNewArrival: !!p.isNewArrival,
    isComingSoon: !!p.isComingSoon,
    isOnSale: sale,
    pinToShopTop: productPinsToShopTop({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      materials: p.materials,
      pinToShopTop: p.pinToShopTop,
    }),
    freeShipping: productQualifiesForFreeShipping({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      materials: p.materials,
      freeShipping: p.freeShipping,
    }),
    reducedShipping: !!p.reducedShipping,
    quantityPriceBreaks: effectiveQuantityPriceBreaks({
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      materials: p.materials,
      quantityPriceBreaks: normalizeQuantityPriceBreaks(p.quantityPriceBreaks),
    }),
    bundleOnlyPricing:
      !!p.bundleOnlyPricing ||
      productUsesBundleOnlyPricing({
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        materials: p.materials,
        quantityPriceBreaks: normalizeQuantityPriceBreaks(p.quantityPriceBreaks),
      }),
    compareAtPrice: sale ? p.compareAtPrice : undefined,
    sku: p.sku || undefined,
    supplier: p.supplier || undefined,
    badge: p.isComingSoon
      ? "coming soon"
      : sale
        ? "sale"
      : p.isBestSeller
        ? "bestseller"
        : p.isNewArrival
          ? "new"
          : undefined,
    careInstructions: p.careInstructions || "Wipe with a soft cloth after wear.",
    dimensions: p.dimensions,
  };
}

export function toCardFromMongo(p: MongoProductLike) {
  const mapped = mapMongoProduct(p);
  const comingSoon = !!mapped.isComingSoon;
  return {
    id: mapped.id,
    name: mapped.name,
    slug: mapped.slug,
    price: mapped.price,
    image: mapped.images[0],
    hoverImage: mapped.images[1],
    badge: mapped.badge,
    isComingSoon: comingSoon,
    isOnSale: !!mapped.isOnSale,
    compareAtPrice: mapped.compareAtPrice,
    inStock: mapped.stock > 0 && !comingSoon,
    sku: mapped.sku,
  };
}
