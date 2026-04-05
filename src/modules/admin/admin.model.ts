import type { UUID, Timestamps, AdminRole } from '../../shared/types/common';

export interface AdminUser extends Timestamps {
  id: UUID;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at?: Date;
}

export interface AdminUserPublic {
  id: UUID;
  email: string;
  first_name: string;
  last_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface DashboardStats {
  total_orders: number;
  total_revenue: number;
  total_customers: number;
  total_products: number;
  recent_orders: DashboardRecentOrder[];
  revenue_by_day: RevenueDataPoint[];
}

export interface DashboardRecentOrder {
  id: UUID;
  order_number: string;
  customer_email: string;
  grand_total: number;
  status: string;
  placed_at: Date;
}

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}
