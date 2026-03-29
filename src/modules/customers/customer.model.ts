import type { UUID, Timestamps } from '../../shared/types/common';

// Reuses auth Customer — the full DB row (without password_hash for reads)
export interface Customer extends Timestamps {
  id: UUID;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_active: boolean;
}

export interface CustomerProfile {
  id: UUID;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
  order_count: number;
  total_spent: number;
}

export interface CustomerListItem {
  id: UUID;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_active: boolean;
  created_at: Date;
}
