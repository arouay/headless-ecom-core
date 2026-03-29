import type { UUID, Timestamps } from '../../shared/types/common';

export interface Wishlist extends Timestamps {
  id: UUID;
  customer_id: UUID;
  name: string;
}

export interface WishlistItem extends Timestamps {
  id: UUID;
  wishlist_id: UUID;
  product_id: UUID;
  variant_id: UUID | null;
}

export interface WishlistItemWithProduct extends WishlistItem {
  product_name: string;
  product_slug: string;
  primary_image_url: string | null;
  variant_price: number | null;
}

export interface WishlistWithItems extends Wishlist {
  items: WishlistItemWithProduct[];
}
