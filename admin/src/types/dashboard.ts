export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  recentOrders: DashboardOrder[];
  revenueByDay: RevenueDataPoint[];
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
