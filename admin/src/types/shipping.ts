export interface ShippingZone {
  id: string;
  name: string;
  countries: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ShippingRate {
  id: string;
  zone_id: string;
  name: string;
  carrier: string;
  min_weight_grams: number;
  max_weight_grams?: number;
  price: number;
  estimated_days_min: number;
  estimated_days_max: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Shipment {
  id: string;
  order_id: string;
  carrier: string;
  tracking_number?: string;
  status: string;
  shipped_at?: string;
  delivered_at?: string;
  created_at: string;
  updated_at: string;
  order_number?: string;
}

export interface CreateShipmentInput {
  order_id: string;
  carrier: string;
  tracking_number?: string;
  status?: string;
}

export interface UpdateShipmentInput {
  status?: string;
  tracking_number?: string;
}

export interface CreateZoneInput {
  name: string;
  countries: string[];
  is_active?: boolean;
}

export interface UpdateZoneInput extends Partial<CreateZoneInput> {}

export interface CreateRateInput {
  name: string;
  carrier: string;
  min_weight_grams: number;
  max_weight_grams?: number;
  price: number;
  estimated_days_min: number;
  estimated_days_max: number;
  is_active?: boolean;
}

export interface UpdateRateInput extends Partial<CreateRateInput> {}
