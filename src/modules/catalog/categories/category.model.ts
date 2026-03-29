import type { UUID, Timestamps } from '../../../shared/types/common';

export interface Category extends Timestamps {
  id: UUID;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  parent_id?: UUID;
  sort_order: number;
  is_active: boolean;
}

export interface CategoryTree extends Category {
  children: CategoryTree[];
}

export interface CategoryWithProductCount extends Category {
  product_count: number;
}
