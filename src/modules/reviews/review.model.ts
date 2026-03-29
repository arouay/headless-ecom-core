import type { UUID, Timestamps } from '../../shared/types/common';

export interface ProductReview extends Timestamps {
  id: UUID;
  product_id: UUID;
  customer_id: UUID;
  title: string;
  body: string;
  rating: number;
  status: 'pending' | 'approved' | 'rejected';
  is_verified_purchase: boolean;
  customer_first_name?: string;
}

export interface ReviewSummary {
  product_id: UUID;
  avg_rating: number;
  count: number;
  distribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}
