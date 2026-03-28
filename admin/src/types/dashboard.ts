export interface DashboardStats {
  total_revenue: number;
  total_orders: number;
  total_customers: number;
  total_products: number;
  recent_orders: DashboardOrder[];
  revenue_by_day: RevenueDataPoint[];
}

export interface DashboardOrder {
  id: string;
  order_number: string;
  customer_email: string;
  grand_total: number;
  status: string;
  placed_at: string;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}
