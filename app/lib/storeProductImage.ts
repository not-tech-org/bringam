import type { StoreProductResp } from "../types/storeProduct";

export const PRODUCT_IMAGE_FALLBACK = "/images/placeholder.png";

export const getStoreProductImage = (
  product: Pick<
    StoreProductResp,
    "productImages" | "productImageUrl" | "imageUrl" | "image"
  >
): string => {
  const image = [
    ...(product.productImages ?? []),
    product.productImageUrl,
    product.imageUrl,
    product.image,
  ].find((value): value is string => Boolean(value?.trim()));

  return image?.trim() || PRODUCT_IMAGE_FALLBACK;
};
