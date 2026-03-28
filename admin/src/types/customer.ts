export interface Customer {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_active: boolean;
  email_verified: boolean;
  created_at: string;
  updated_at: string;
  order_count?: number;
  total_spent?: number;
}

export interface UpdateCustomerInput {
  is_active?: boolean;
  email_verified?: boolean;
}

export interface CustomerSearchParams {
  page?: number;
  limit?: number;
  q?: string;
}
