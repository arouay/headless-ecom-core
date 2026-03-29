import type { UUID, Timestamps } from '../../shared/types/common';

export interface Pricebook extends Timestamps {
  id: UUID;
  name: string;
  description: string | null;
  priority: number;
  is_active: boolean;
  is_default: boolean;
}

export interface PricebookEntry extends Timestamps {
  id: UUID;
  pricebook_id: UUID;
  variant_id: UUID;
  price: number;
  compare_at_price: number | null;
  min_quantity: number;
  start_date: Date | null;
  end_date: Date | null;
}
