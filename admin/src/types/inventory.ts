export interface InventoryLocation {
  id: string;
  name: string;
  address?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InventoryItem {
  id: string;
  variant_id: string;
  location_id: string;
  quantity: number;
  reserved: number;
  low_stock_threshold: number;
  created_at: string;
  updated_at: string;
  variant_sku?: string;
  variant_name?: string;
  product_name?: string;
  location_name?: string;
}

export interface CreateLocationInput {
  name: string;
  address?: string;
  is_active?: boolean;
}

export interface UpdateLocationInput extends Partial<CreateLocationInput> {}

export interface CreateItemInput {
  variant_id: string;
  location_id: string;
  quantity: number;
  low_stock_threshold?: number;
}

export interface AdjustStockInput {
  adjustment: number;
  reason?: string;
}

export interface InventorySearchParams {
  page?: number;
  limit?: number;
  low_stock?: boolean;
  location_id?: string;
}
