export interface Pricebook {
  id: string;
  name: string;
  description?: string;
  currency: string;
  priority: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PricebookEntry {
  id: string;
  pricebook_id: string;
  variant_id: string;
  price: number;
  min_quantity: number;
  starts_at?: string;
  ends_at?: string;
  created_at: string;
  updated_at: string;
  variant_sku?: string;
  variant_name?: string;
  product_name?: string;
}

export interface CreatePricebookInput {
  name: string;
  description?: string;
  currency?: string;
  priority?: number;
  is_active?: boolean;
}

export interface UpdatePricebookInput extends Partial<CreatePricebookInput> {}

export interface CreatePricebookEntryInput {
  variant_id: string;
  price: number;
  min_quantity?: number;
  starts_at?: string;
  ends_at?: string;
}

export interface UpdatePricebookEntryInput extends Partial<CreatePricebookEntryInput> {}
