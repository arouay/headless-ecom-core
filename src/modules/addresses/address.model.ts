import type { UUID, Timestamps } from '../../shared/types/common';

export interface Address extends Timestamps {
  id: UUID;
  customer_id: UUID;
  type: 'shipping' | 'billing';
  first_name: string;
  last_name: string;
  company: string | null;
  address_line1: string;
  address_line2: string | null;
  city: string;
  province: string;
  postal_code: string;
  country_code: string;
  phone: string | null;
  is_default: boolean;
}
