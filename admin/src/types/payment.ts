export interface Payment {
  id: string;
  order_id: string;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  provider_payment_id?: string;
  created_at: string;
  updated_at: string;
  order_number?: string;
}
