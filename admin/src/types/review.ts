export interface Review {
  id: string;
  product_id: string;
  customer_id: string;
  rating: number;
  title?: string;
  comment?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  updated_at: string;
  product_name?: string;
  customer_email?: string;
  customer_name?: string;
}

export interface ModerateReviewInput {
  status: 'approved' | 'rejected';
}

export interface ReviewSearchParams {
  page?: number;
  limit?: number;
  status?: string;
}
