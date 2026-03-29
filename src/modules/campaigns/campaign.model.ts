import type { UUID, Timestamps } from '../../shared/types/common';

export interface Campaign extends Timestamps {
  id: UUID;
  name: string;
  slug: string;
  description?: string;
  banner_image_url?: string;
  is_active: boolean;
  starts_at: Date;
  ends_at?: Date;
  sort_order: number;
}

export interface CampaignProduct {
  campaign_id: UUID;
  product_id: UUID;
  sort_order: number;
}

export interface CampaignProductDetail {
  product_id: UUID;
  name: string;
  slug: string;
  primary_image_url?: string;
  base_price: number;
  sort_order: number;
}

export interface CampaignWithProducts extends Campaign {
  products: CampaignProductDetail[];
}
