export interface Campaign {
  id: string;
  name: string;
  slug: string;
  description?: string;
  banner_url?: string;
  starts_at?: string;
  ends_at?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  products?: CampaignProduct[];
}

export interface CampaignProduct {
  product_id: string;
  product_name: string;
  sort_order: number;
}

export interface CreateCampaignInput {
  name: string;
  description?: string;
  banner_url?: string;
  starts_at?: string;
  ends_at?: string;
  is_active?: boolean;
}

export interface UpdateCampaignInput extends Partial<CreateCampaignInput> {}

export interface AddCampaignProductInput {
  product_id: string;
  sort_order?: number;
}
