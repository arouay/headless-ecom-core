import api from '@/lib/axios';
import type { ApiResponse } from '@/types/api';
import type { Shipment, ShippingZone, ShippingRate, CreateShipmentInput, UpdateShipmentInput, CreateZoneInput, UpdateZoneInput, CreateRateInput, UpdateRateInput } from '@/types/shipping';

export const shippingService = {
  // Shipments
  listShipments: () =>
    api.get<ApiResponse<Shipment[]>>('/shipping').then((r) => r.data.data),

  createShipment: (data: CreateShipmentInput) =>
    api.post<ApiResponse<Shipment>>('/shipping', data).then((r) => r.data.data),

  updateShipment: (id: string, data: UpdateShipmentInput) =>
    api.patch<ApiResponse<Shipment>>(`/shipping/${id}`, data).then((r) => r.data.data),

  // Zones
  listZones: () =>
    api.get<ApiResponse<ShippingZone[]>>('/shipping/zones').then((r) => r.data.data),

  createZone: (data: CreateZoneInput) =>
    api.post<ApiResponse<ShippingZone>>('/shipping/zones', data).then((r) => r.data.data),

  updateZone: (id: string, data: UpdateZoneInput) =>
    api.patch<ApiResponse<ShippingZone>>(`/shipping/zones/${id}`, data).then((r) => r.data.data),

  // Rates
  listRates: (zoneId: string) =>
    api.get<ApiResponse<ShippingRate[]>>(`/shipping/zones/${zoneId}/rates`).then((r) => r.data.data),

  createRate: (zoneId: string, data: CreateRateInput) =>
    api.post<ApiResponse<ShippingRate>>(`/shipping/zones/${zoneId}/rates`, data).then((r) => r.data.data),

  updateRate: (id: string, data: UpdateRateInput) =>
    api.patch<ApiResponse<ShippingRate>>(`/shipping/rates/${id}`, data).then((r) => r.data.data),

  deleteRate: (id: string) =>
    api.delete(`/shipping/rates/${id}`),
};
