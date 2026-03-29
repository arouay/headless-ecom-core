import type { UUID, Timestamps } from '../../shared/types/common';

export type ShipmentStatus =
  | 'pending'
  | 'label_created'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'returned'
  | 'failed';

export interface ShippingZone extends Timestamps {
  id: UUID;
  name: string;
  countries: string[];
  is_active: boolean;
}

export interface ShippingRate extends Timestamps {
  id: UUID;
  zone_id: UUID;
  name: string;
  min_weight_grams: number;
  max_weight_grams: number;
  price: number;
  estimated_days_min: number;
  estimated_days_max: number;
  is_active: boolean;
}

export interface Shipment extends Timestamps {
  id: UUID;
  order_id: UUID;
  carrier: string;
  tracking_number: string | null;
  status: ShipmentStatus;
  shipping_rate_id: UUID | null;
  label_url: string | null;
  estimated_delivery: Date | null;
  shipped_at: Date | null;
  delivered_at: Date | null;
}

export interface TrackingEvent {
  timestamp: Date;
  status: string;
  location: string | null;
  description: string;
}

export interface TrackingInfo {
  trackingNumber: string;
  carrier: string;
  status: ShipmentStatus;
  estimatedDelivery: Date | null;
  events: TrackingEvent[];
}
