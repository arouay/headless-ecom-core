import { UUID, Timestamps } from '../../shared/types/common';

export interface InventoryLocation extends Timestamps {
  id: UUID;
  name: string;
  address: string | null;
  city: string | null;
  country: string | null;
  is_active: boolean;
}

export interface InventoryItem extends Timestamps {
  id: UUID;
  variant_id: UUID;
  location_id: UUID;
  quantity: number;
  reserved: number;
  low_stock_threshold: number;
}

export interface StockAdjustment extends Timestamps {
  id: UUID;
  inventory_item_id: UUID;
  delta: number;
  reason: string | null;
  adjusted_by: UUID | null;
}
