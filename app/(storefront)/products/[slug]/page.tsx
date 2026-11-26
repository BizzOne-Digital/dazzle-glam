"use client";

import { useMemo, useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Heart, Minus, Plus, Share2, Truck, Mail } from "lucide-react";
import { toast } from "sonner";
import { Container } from "@/components/ui/Container";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ProductGrid } from "@/components/products/ProductGrid";
import { demoProducts, toCardProduct, type DemoProduct } from "@/lib/data/demo";
import { useCartStore } from "@/lib/store/cart";
import { formatCurrency } from "@/lib/utils";
import {
  calculateQuantityBreakTotal,
  formatQuantityBreakLabel,
  type QuantityPriceBreak,
} from "@/lib/pricing/quantityBreaks";
import {
  matchesFundraisingProduct,
  productUsesBundleOnlyPricing,
} from "@/lib/products/promotions";
import { MAX_PRODUCT_IMAGES } from "@/config/site";
import { submitSizeInquiry } from "@/actions/sizeInquiry";
import {
  categoryNeedsSizes,
  getSizePresetsForCategory,
  getCategoryLabel,
  sizeLabel,
} from "@/lib/productSizes";
import {
  categoryUsesColorSizeMatrix,
  findVariantStock,
  totalVariantStock,
} from "@/lib/productVariants";
import {
  PageEnter,
  FloatingOrbs,
  motion,
} from "@/components/animations/PageMotion";
import { ScrollReveal } from "@/components/animations/ScrollReveal";

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const [product, setProduct] = useState<DemoProduct | null>(
    () => demoProducts.find((p) => p.slug === params.slug) || null
  );
  const [catalog, setCatalog] = useState(demoProducts);
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [selectedBundle, setSelectedBundle] =
    useState<QuantityPriceBreak | null>(null);
  const [bundleError, setBundleError] = useState(false);
  const [zoom, setZoom] = useState(false);
  const [openAcc, setOpenAcc] = useState("");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedWidth, setSelectedWidth] = useState<string | null>(null);
  const [sizeError, setSizeError] = useState(false);
  const [widthError, setWidthError] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [colorError, setColorError] = useState(false);

  // Live sizes fetched from API (admin-managed via MongoDB)
  const [liveSizes, setLiveSizes] = useState<string[] | null>(null);

  useEffect(() => {
    setSelectedSize(null);
    setSelectedWidth(null);
    setSelectedColor(null);
    setSizeError(false);
    setWidthError(false);
    setColorError(false);
    setLiveSizes(null);
  }, [params.slug]);

  useEffect(() => {
    fetch(`/api/products/by-slug/${params.slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.product) setProduct(data.product);
      })
      .catch(() => undefined);
    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.products) && data.products.length) {
          setCatalog(data.products);
        }
      })
      .catch(() => undefined);
  }, [params.slug]);

  const isFundraisingBracelet = product
    ? matchesFundraisingProduct({
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        materials: product.materials,
      })
    : false;

  useEffect(() => {
    if (!product) return;
    if (isFundraisingBracelet || !categoryNeedsSizes(product.category)) {
      setLiveSizes([]);
      return;
    }

    const widthVariants = product.widthVariants ?? [];
    const hasWidthVariants = widthVariants.length > 0;

    if (hasWidthVariants && !selectedWidth) {
      setLiveSizes([]);
      return;
    }

    const url = hasWidthVariants
      ? `/api/products/${product.slug}/sizes?width=${encodeURIComponent(selectedWidth!)}`
      : `/api/products/${product.slug}/sizes`;

    fetch(url)
      .then((r) => r.json())
      .then((data) => setLiveSizes(data.sizes ?? []))
      .catch(() => setLiveSizes(product.sizes));
  }, [product, selectedWidth, isFundraisingBracelet]);

  useEffect(() => {
    setSelectedSize(null);
    setSizeError(false);
  }, [selectedColor]);

  // Use live sizes if loaded, otherwise fall back to demo data
  const availableSizes = liveSizes ?? product?.sizes ?? [];
  const availableColors = product?.colors ?? [];
  const widthVariants = product?.widthVariants ?? [];
  const hasWidthVariants = widthVariants.length > 0;
  const selectedWidthVariant = widthVariants.find((w) => w.width === selectedWidth);
  const heroImage =
    (hasWidthVariants && selectedWidthVariant?.image
      ? selectedWidthVariant.image
      : product?.images[active] || product?.images[0]) ?? "/images/products/placeholder.png";
  const productCategory = product?.category || "rings";
  const sizePresets = getSizePresetsForCategory(productCategory);
  const showSizeSection =
    categoryNeedsSizes(productCategory) && !isFundraisingBracelet;
  const showColorSection = availableColors.length > 0;
  const usesVariantMatrix = categoryUsesColorSizeMatrix(productCategory);
  const variantSizeOptions = product?.sizeOptions ?? [];
  const showVariantSizeSection =
    usesVariantMatrix && variantSizeOptions.length > 0;
  const selectedVariantStock =
    showVariantSizeSection && selectedColor && selectedSize
      ? findVariantStock(product?.variants, selectedColor, selectedSize)
      : null;
  const totalVariantStockCount = usesVariantMatrix
    ? totalVariantStock(product?.variants)
    : 0;

  // Inquiry form state
  const [showInquiry, setShowInquiry] = useState(false);
  const [inquirySize, setInquirySize] = useState("");
  const [inquiryName, setInquiryName] = useState("");
  const [inquiryEmail, setInquiryEmail] = useState("");
  const [inquiryNotes, setInquiryNotes] = useState("");
  const [inquiryLoading, setInquiryLoading] = useState(false);

  const addItem = useCartStore((s) => s.addItem);

  const related = useMemo(() => {
    if (!product) return [];
    return catalog
      .filter((p) => p.id !== product.id && p.slug !== product.slug)
      .slice(0, 4)
      .map(toCardProduct);
  }, [product, catalog]);

  if (!product) {
    return (
      <Container className="py-40 text-center">
        <h1 className="font-heading text-4xl">Piece not found</h1>
        <Button asChild className="mt-6">
          <Link href="/shop">Back to Shop</Link>
        </Button>
      </Container>
    );
  }

  const hasSizes = availableSizes.length > 0;
  const hasColors = availableColors.length > 0;
  const comingSoon = !!product.isComingSoon || product.badge === "coming soon";
  const isInStock = usesVariantMatrix
    ? selectedVariantStock !== null
      ? selectedVariantStock > 0
      : totalVariantStockCount > 0
    : product.stock > 0;

  const volumeDeals = product.quantityPriceBreaks ?? [];
  const hasPackPricing = volumeDeals.length > 0;
  const bundleOnly =
    hasPackPricing &&
    productUsesBundleOnlyPricing({
      name: product.name,
      slug: product.slug,
      sku: product.sku,
      materials: product.materials,
      quantityPriceBreaks: volumeDeals,
      bundleOnlyPricing: product.bundleOnlyPricing,
    });
  const selectedLineTotal = bundleOnly
    ? selectedBundle?.price ?? null
    : calculateQuantityBreakTotal(product.price, qty, volumeDeals);

  const add = () => {
    if (comingSoon) {
      toast.error("This piece is coming soon");
      return;
    }
    if (hasWidthVariants && !selectedWidth) {
      setWidthError(true);
      toast.error("Please select a band width first");
      return;
    }
    if (showVariantSizeSection) {
      if (!selectedColor) {
        setColorError(true);
        toast.error("Please select a color first");
        return;
      }
      if (!selectedSize) {
        setSizeError(true);
        toast.error("Please select a size first");
        return;
      }
      if ((selectedVariantStock ?? 0) <= 0) {
        toast.error("This color and size combination is out of stock");
        return;
      }
    } else if (showSizeSection && hasSizes && !selectedSize) {
      setSizeError(true);
      toast.error("Please select a size first");
      return;
    }
    if (!showVariantSizeSection && hasColors && !selectedColor) {
      setColorError(true);
      toast.error("Please select a color first");
      return;
    }
    if (bundleOnly) {
      if (!selectedBundle) {
        setBundleError(true);
        toast.error("Please choose a pack size");
        return;
      }
    }
    const packQty = bundleOnly ? selectedBundle!.quantity : qty;
    const packLabel = bundleOnly
      ? formatQuantityBreakLabel(selectedBundle!)
      : null;
    const variantParts = [
      selectedWidth || null,
      selectedSize ? sizeLabel(selectedSize, productCategory) : null,
      selectedColor || null,
      packLabel,
    ].filter(Boolean);
    const variantIdParts = [
      selectedWidth ? `w:${selectedWidth}` : null,
      selectedSize ? `s:${selectedSize}` : null,
      selectedColor ? `c:${selectedColor}` : null,
      bundleOnly && selectedBundle
        ? `pack:${selectedBundle.quantity}`
        : null,
    ].filter(Boolean);
    addItem({
      productId: product.id,
      name: product.name,
      price: product.price,
      image: heroImage || product.images[0],
      quantity: packQty,
      variantId: variantIdParts.length ? variantIdParts.join("|") : undefined,
      variantLabel: variantParts.length ? variantParts.join(" · ") : undefined,
      sku: product.sku,
      freeShipping: !!product.freeShipping,
      reducedShipping: !!product.reducedShipping,
      quantityPriceBreaks: volumeDeals.length ? volumeDeals : undefined,
      bundleOnlyPricing: bundleOnly || undefined,
      fixedLineTotal:
        bundleOnly && selectedBundle ? selectedBundle.price : undefined,
    });
    toast.success("Added to bag");
  };

  const handleSizeInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inquirySize || !inquiryName || !inquiryEmail) return;
    setInquiryLoading(true);
    const result = await submitSizeInquiry({
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      customerName: inquiryName,
      customerEmail: inquiryEmail,
      desiredSize: inquirySize,
      notes: inquiryNotes,
    });
    setInquiryLoading(false);
    if (result.success) {
      toast.success(result.message);
      setShowInquiry(false);
      setInquiryName("");
      setInquiryEmail("");
      setInquirySize("");
      setInquiryNotes("");
    } else {
      toast.error(result.message || "Something went wrong");
    }
  };

  return (
    <PageEnter className="relative pb-28 pt-8 md:pb-20">
      <FloatingOrbs />
      <Container>
        <div className="grid gap-10 lg:grid-cols-2">
          <ScrollReveal direction="left">
            <div>
              <motion.div
                className="relative aspect-square overflow-hidden rounded-2xl border border-white/10"
                onMouseEnter={() => setZoom(true)}
                onMouseLeave={() => setZoom(false)}
                initial={{ opacity: 0, scale: 1.04 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.8 }}
              >
                <Image
                  src={heroImage}
                  alt={product.name}
                  fill
                  className={`object-contain object-center p-4 sm:p-6 transition duration-500 ${zoom ? "scale-105" : "scale-100"}`}
                  sizes="(max-width:1024px) 100vw, 50vw"
                  priority
                />
                {product.badge && (
                  <div className="absolute left-4 top-4">
                    <Badge
                      variant={
                        product.badge === "sale"
                          ? "sale"
                          : product.badge === "coming soon"
                            ? "comingSoon"
                            : "fuchsia"
                      }
                    >
                      {product.badge}
                    </Badge>
                  </div>
                )}
              </motion.div>
              <div className="mt-3 flex gap-3">
                {(hasWidthVariants
                  ? widthVariants
                      .map((w) => w.image)
                      .filter((img): img is string => !!img)
                  : product.images.slice(0, MAX_PRODUCT_IMAGES)
                ).map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => {
                      if (hasWidthVariants) {
                        const match = widthVariants.find((w) => w.image === img);
                        if (match) setSelectedWidth(match.width);
                      } else {
                        setActive(i);
                      }
                    }}
                    className={`relative h-20 w-20 overflow-hidden rounded-lg border ${
                      hasWidthVariants
                        ? selectedWidthVariant?.image === img
                          ? "border-fuchsia"
                          : "border-white/10"
                        : active === i
                          ? "border-fuchsia"
                          : "border-white/10"
                    }`}
                  >
                    <Image
                      src={img}
                      alt=""
                      fill
                      className="object-contain object-center p-1"
                      sizes="80px"
                      onError={(e) => {
                        // hide thumbnails whose image file doesn't exist yet
                        (e.currentTarget.closest("button") as HTMLElement).style.display = "none";
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>

          <ScrollReveal direction="right" delay={0.1}>
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-fuchsia">
                {getCategoryLabel(product.category)}
              </p>
              <h1 className="mt-2 font-heading text-3xl text-white md:text-5xl">
                {product.name}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {!hasPackPricing && (
                  <>
                    <span
                      className={`text-2xl ${
                        product.isOnSale &&
                        (product.compareAtPrice || 0) > product.price
                          ? "font-semibold text-red-500"
                          : "text-silver"
                      }`}
                    >
                      {formatCurrency(product.price)}
                    </span>
                    {product.isOnSale &&
                      (product.compareAtPrice || 0) > product.price && (
                        <span className="text-white/45 line-through">
                          {formatCurrency(product.compareAtPrice || 0)}
                        </span>
                      )}
                  </>
                )}
                {product.sku && (
                  <span className="rounded border border-white/15 px-2.5 py-1 font-body text-xs tracking-wide text-white/55">
                    SKU {product.sku}
                  </span>
                )}
              </div>
              {hasPackPricing && bundleOnly && (
                <div className="mt-5">
                  <p className="mb-2 text-sm uppercase tracking-[0.18em] text-white/70">
                    Choose your pack
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    {volumeDeals.map((deal) => {
                      const isSelected =
                        selectedBundle?.quantity === deal.quantity &&
                        selectedBundle?.price === deal.price;
                      return (
                        <button
                          key={`${deal.quantity}-${deal.price}`}
                          type="button"
                          onClick={() => {
                            setSelectedBundle(deal);
                            setBundleError(false);
                            setQty(deal.quantity);
                          }}
                          className={`flex-1 rounded-lg border px-4 py-3 text-left transition ${
                            isSelected
                              ? "border-fuchsia bg-fuchsia/20 text-white"
                              : "border-white/20 text-white/80 hover:border-fuchsia"
                          }`}
                        >
                          <span className="block font-medium">
                            {formatQuantityBreakLabel(deal)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {bundleError && (
                    <p className="mt-2 text-xs text-red-400">
                      Please select 2 for $5.50 or 4 for $10.00
                    </p>
                  )}
                </div>
              )}
              {volumeDeals.length > 0 && !bundleOnly && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {volumeDeals.map((deal) => (
                    <button
                      key={`${deal.quantity}-${deal.price}`}
                      type="button"
                      onClick={() => setQty(deal.quantity)}
                      className="rounded-full border border-fuchsia/40 bg-fuchsia/10 px-3 py-1 text-sm text-fuchsia transition hover:bg-fuchsia/20"
                    >
                      {formatQuantityBreakLabel(deal)}
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-5 text-white/65">{product.description}</p>
              <p className="mt-3 text-sm text-white/45">
                Materials: {product.materials.join(", ")}
              </p>
              <p
                className={`mt-2 text-sm ${
                  comingSoon
                    ? "font-semibold text-fuchsia"
                    : isInStock
                      ? "text-emerald-400"
                      : "text-red-400"
                }`}
              >
                {comingSoon
                  ? "Coming soon"
                  : isInStock
                    ? selectedVariantStock !== null
                      ? `${selectedVariantStock} in stock for this option`
                      : "In stock"
                    : "Out of stock"}
              </p>

              {/* ── Color Selector ── */}
              {showColorSection && (
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm uppercase tracking-[0.18em] text-white/70">
                      Color
                      {selectedColor && (
                        <span className="ml-2 text-fuchsia">— {selectedColor}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {availableColors.map((color) => {
                      const isSelected = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          onClick={() => {
                            setSelectedColor(color);
                            setColorError(false);
                          }}
                          className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                            isSelected
                              ? "border-fuchsia bg-fuchsia text-white"
                              : "border-white/20 text-white hover:border-fuchsia hover:text-fuchsia"
                          }`}
                        >
                          {color}
                        </button>
                      );
                    })}
                  </div>
                  {colorError && (
                    <p className="mt-2 text-xs text-red-400">
                      Please select a color to continue
                    </p>
                  )}
                </div>
              )}

              {/* ── Size Selector (pet collars: color + size matrix) ── */}
              {showVariantSizeSection && (
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm uppercase tracking-[0.18em] text-white/70">
                      Size
                      {selectedSize && (
                        <span className="ml-2 text-fuchsia">— {selectedSize}</span>
                      )}
                    </p>
                  </div>
                  {!selectedColor ? (
                    <p className="text-sm text-white/45">
                      Select a color first to see available sizes.
                    </p>
                  ) : (
                    <>
                      <div className="flex flex-wrap gap-2">
                        {variantSizeOptions.map((size) => {
                          const available =
                            findVariantStock(
                              product.variants,
                              selectedColor,
                              size
                            ) > 0;
                          const isSelected = selectedSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              disabled={!available}
                              onClick={() => {
                                setSelectedSize(size);
                                setSizeError(false);
                              }}
                              className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                                isSelected
                                  ? "border-fuchsia bg-fuchsia text-white"
                                  : available
                                    ? "border-white/20 text-white hover:border-fuchsia hover:text-fuchsia"
                                    : "cursor-not-allowed border-white/8 text-white/20"
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                      {sizeError && (
                        <p className="mt-2 text-xs text-red-400">
                          Please select a size to continue
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ── Width Selector (rings with band variants) ── */}
              {showSizeSection && hasWidthVariants && (
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm uppercase tracking-[0.18em] text-white/70">
                      Band Width
                      {selectedWidth && (
                        <span className="ml-2 text-fuchsia">— {selectedWidth}</span>
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {widthVariants.map((wv) => {
                      const isSelected = selectedWidth === wv.width;
                      return (
                        <button
                          key={wv.width}
                          type="button"
                          onClick={() => {
                            setSelectedWidth(wv.width);
                            setWidthError(false);
                          }}
                          className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                            isSelected
                              ? "border-fuchsia bg-fuchsia text-white"
                              : "border-white/20 text-white hover:border-fuchsia hover:text-fuchsia"
                          }`}
                        >
                          {wv.width}
                        </button>
                      );
                    })}
                  </div>
                  {widthError && (
                    <p className="mt-2 text-xs text-red-400">
                      Please select a band width to continue
                    </p>
                  )}
                </div>
              )}

              {/* ── Size Selector (rings / bracelets) ── */}
              {showSizeSection && (!hasWidthVariants || selectedWidth) && (
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-sm uppercase tracking-[0.18em] text-white/70">
                    {productCategory === "bracelets" ? "Bracelet Size" : "Ring Size"}
                    {selectedSize && (
                      <span className="ml-2 text-fuchsia">— {selectedSize}</span>
                    )}
                  </p>
                </div>

                {hasSizes ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {sizePresets.map((size) => {
                        const available = availableSizes.includes(size);
                        const isSelected = selectedSize === size;
                        const isNumeric = /^\d+$/.test(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            disabled={!available}
                            onClick={() => {
                              setSelectedSize(size);
                              setSizeError(false);
                            }}
                            className={`relative rounded-lg border text-sm font-medium transition ${
                              isNumeric ? "h-10 w-10" : "h-10 px-3"
                            } ${
                                isSelected
                                  ? "border-fuchsia bg-fuchsia text-white"
                                  : available
                                    ? "border-white/20 text-white hover:border-fuchsia hover:text-fuchsia"
                                    : "cursor-not-allowed border-white/8 text-white/20"
                              }`}
                          >
                            {size}
                            {!available && (
                              <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 rotate-45 bg-white/15" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {sizeError && (
                      <p className="mt-2 text-xs text-red-400">
                        Please select a size to continue
                      </p>
                    )}
                    <p className="mt-2 text-xs text-white/40">
                      Don&apos;t see your size?{" "}
                      <button
                        type="button"
                        className="text-fuchsia underline-offset-2 hover:underline"
                        onClick={() => setShowInquiry(true)}
                      >
                        Request it
                      </button>
                    </p>
                  </>
                ) : (
                  /* No sizes set — show inquiry prompt */
                  <div className="rounded-xl border border-fuchsia/20 bg-fuchsia/5 p-4">
                    <p className="text-sm text-white/70">
                      Sizes for this piece are being arranged. Let us know your
                      size and we&apos;ll email you the moment it&apos;s available.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      className="mt-3 border-fuchsia/40 text-fuchsia hover:bg-fuchsia/10"
                      onClick={() => setShowInquiry(true)}
                    >
                      <Mail className="h-4 w-4" />
                      Inquire about size
                    </Button>
                  </div>
                )}
              </div>
              )}

              {/* ── Size Inquiry Form ── */}
              {showSizeSection && showInquiry && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-5 rounded-xl border border-fuchsia/25 bg-white/[0.03] p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-heading text-lg text-white">
                      Size Availability Request
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowInquiry(false)}
                      className="text-white/40 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                  <form onSubmit={handleSizeInquiry} className="space-y-3">
                    {/* Size choice */}
                    <div>
                      <label className="mb-1.5 block text-xs uppercase tracking-[0.15em] text-white/60">
                        Desired Size <span className="text-fuchsia">*</span>
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {sizePresets.map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setInquirySize(size)}
                            className={`rounded-lg border text-sm font-medium transition ${
                              /^\d+$/.test(size) ? "h-9 w-9" : "h-9 px-3"
                            } ${
                                inquirySize === size
                                  ? "border-fuchsia bg-fuchsia text-white"
                                  : "border-white/20 text-white hover:border-fuchsia"
                              }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-xs uppercase tracking-[0.15em] text-white/60">
                          Your Name <span className="text-fuchsia">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={inquiryName}
                          onChange={(e) => setInquiryName(e.target.value)}
                          placeholder="Your name"
                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/30 focus:border-fuchsia focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs uppercase tracking-[0.15em] text-white/60">
                          Email <span className="text-fuchsia">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={inquiryEmail}
                          onChange={(e) => setInquiryEmail(e.target.value)}
                          placeholder="your@email.com"
                          className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/30 focus:border-fuchsia focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs uppercase tracking-[0.15em] text-white/60">
                        Notes (optional)
                      </label>
                      <textarea
                        value={inquiryNotes}
                        onChange={(e) => setInquiryNotes(e.target.value)}
                        placeholder="Anything else we should know?"
                        rows={2}
                        className="w-full rounded-lg border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/30 focus:border-fuchsia focus:outline-none resize-none"
                      />
                    </div>

                    <Button
                      type="submit"
                      loading={inquiryLoading}
                      disabled={!inquirySize || !inquiryName || !inquiryEmail}
                      className="w-full"
                    >
                      <Mail className="h-4 w-4" />
                      Submit Request
                    </Button>
                  </form>
                </motion.div>
              )}

              {volumeDeals.length > 0 && !comingSoon && selectedLineTotal !== null && (
                <p className="mt-4 text-sm text-white/60">
                  {bundleOnly && selectedBundle
                    ? `Selected: ${formatQuantityBreakLabel(selectedBundle)} — `
                    : `${qty} item${qty === 1 ? "" : "s"}: `}
                  <span className="font-medium text-white">
                    {formatCurrency(selectedLineTotal)}
                  </span>
                  {!bundleOnly &&
                    selectedLineTotal !== product.price * qty && (
                      <span className="ml-2 text-fuchsia">(volume price)</span>
                    )}
                </p>
              )}

              <div className="mt-6 flex items-center gap-3">
                {!comingSoon && !bundleOnly && (
                  <div className="flex items-center rounded-sm border border-white/15">
                    <button
                      type="button"
                      className="p-3"
                      aria-label="Decrease quantity"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center">{qty}</span>
                    <button
                      type="button"
                      className="p-3"
                      aria-label="Increase quantity"
                      onClick={() => setQty((q) => q + 1)}
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                )}
                {comingSoon ? (
                  <Button disabled className="flex-1" variant="secondary">
                    Coming Soon
                  </Button>
                ) : (
                  <Button onClick={add} disabled={product.stock < 1} className="flex-1">
                    Add to Bag
                  </Button>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                {!comingSoon && (
                  <Button variant="secondary" className="flex-1" onClick={add}>
                    Buy Now
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Wishlist"
                  onClick={() => toast.success("Saved to wishlist")}
                >
                  <Heart className="h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Share"
                  onClick={() => {
                    navigator.clipboard?.writeText(window.location.href);
                    toast.success("Link copied");
                  }}
                >
                  <Share2 className="h-5 w-5" />
                </Button>
              </div>

              <p className="mt-6 flex items-start gap-2 text-sm text-silver">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia" />
                <span>
                  {product.freeShipping
                    ? "Free standard shipping on this item · Easy returns"
                    : product.reducedShipping
                      ? "Standard shipping just $3.99 on this item · Easy returns"
                      : "Free shipping on qualifying orders · Easy returns"}
                </span>
              </p>

              <div className="mt-8 divide-y divide-white/10 border-t border-white/10">
                {[
                  {
                    id: "care",
                    title: "Care Instructions",
                    body: product.careInstructions,
                  },
                  {
                    id: "ship",
                    title: "Shipping & Returns",
                    body: "Canada and USA delivery available. Most orders ship within 2–4 business days. Returns accepted within 14 days for unworn items in original packaging.",
                  },
                ].map((a) => (
                  <div key={a.id}>
                    <button
                      type="button"
                      className="flex w-full items-center justify-between py-4 text-left text-sm uppercase tracking-[0.2em]"
                      onClick={() => setOpenAcc(openAcc === a.id ? "" : a.id)}
                    >
                      {a.title}
                      <span>{openAcc === a.id ? "−" : "+"}</span>
                    </button>
                    {openAcc === a.id && (
                      <p className="pb-4 text-sm leading-relaxed text-white/60">{a.body}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </div>

        <ScrollReveal direction="up" className="mt-20">
          <h2 className="font-heading text-3xl text-white">You May Also Love</h2>
          <div className="mt-8">
            <ProductGrid products={related} columns={5} />
          </div>
        </ScrollReveal>
      </Container>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-black/95 p-3 pb-safe backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 text-sm">{product.name}</p>
            <p
              className={
                product.isOnSale &&
                (product.compareAtPrice || 0) > product.price
                  ? "font-semibold text-red-500"
                  : "text-silver"
              }
            >
              {formatCurrency(product.price)}
            </p>
          </div>
          {comingSoon ? (
            <Button className="shrink-0" variant="secondary" disabled>
              Coming Soon
            </Button>
          ) : (
            <Button className="shrink-0" onClick={add}>
              Add to Bag
            </Button>
          )}
        </div>
      </div>
    </PageEnter>
  );
}
