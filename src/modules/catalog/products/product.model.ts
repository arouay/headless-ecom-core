import type { UUID, Timestamps } from '../../../shared/types/common';

export type ProductStatus = 'draft' | 'active' | 'archived';

export interface Product extends Timestamps {
  id: UUID;
  name: string;
  slug: string;
  description?: string;
  short_description?: string;
  sku?: string;
  brand_id?: UUID;
  status: ProductStatus;
  is_featured: boolean;
  meta_title?: string;
  meta_description?: string;
  search_vector?: string;
}

export interface ProductVariant extends Timestamps {
  id: UUID;
  product_id: UUID;
  name: string;
  sku: string;
  barcode?: string;
  price: number;
  compare_at_price?: number;
  cost_price?: number;
  weight_grams?: number;
  is_active: boolean;
  sort_order: number;
}

export interface ProductAttribute {
  id: UUID;
  variant_id: UUID;
  attribute_name: string;
  attribute_value: string;
}

export interface ProductImage {
  id: UUID;
  product_id: UUID;
  url: string;
  alt_text?: string;
  sort_order: number;
  is_primary: boolean;
}

export interface ProductCategory {
  product_id: UUID;
  category_id: UUID;
}

export interface ProductDetail extends Product {
  variants: ProductVariant[];
  images: ProductImage[];
  attributes: ProductAttribute[];
  categories: Array<{ id: UUID; name: string; slug: string }>;
  brand?: { id: UUID; name: string; slug: string } | null;
}

export interface ProductSearchParams {
  q?: string;
  category?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  status?: ProductStatus;
  is_featured?: boolean;
  sort?: string;
  page: number;
  limit: number;
}
