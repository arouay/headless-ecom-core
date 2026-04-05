export interface Product {
  id: string;
  name: string;
  slug: string;
  description?: string;
  short_description?: string;
  sku?: string;
  brand_id?: string;
  status: 'active' | 'draft' | 'archived';
  is_featured: boolean;
  meta_title?: string;
  meta_description?: string;
  created_at: string;
  updated_at: string;
  variants?: ProductVariant[];
  images?: ProductImage[];
  categories?: ProductCategory[];
  brand?: { id: string; name: string; slug: string } | null;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  sku: string;
  barcode?: string;
  price: number;
  compare_at_price?: number;
  cost_price?: number;
  weight_grams?: number;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text?: string;
  sort_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface CreateProductInput {
  name: string;
  sku?: string;
  description?: string;
  short_description?: string;
  brand_id?: string;
  status?: string;
  is_featured?: boolean;
  meta_title?: string;
  meta_description?: string;
  category_ids?: string[];
}

export interface UpdateProductInput extends Partial<CreateProductInput> {}

export interface CreateVariantInput {
  name: string;
  sku: string;
  price: number;
  compare_at_price?: number;
  cost_price?: number;
  weight_grams?: number;
  barcode?: string;
  is_active?: boolean;
}

export interface UpdateVariantInput extends Partial<CreateVariantInput> {}

export interface CreateImageInput {
  url: string;
  alt_text?: string;
  sort_order?: number;
  is_primary?: boolean;
}

export interface UpdateImageInput {
  alt_text?: string | null;
  sort_order?: number;
  is_primary?: boolean;
}

export interface ProductSearchParams {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
  brand?: string;
  category?: string;
}
