import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type { InventoryLocation, InventoryItem, CreateLocationInput, UpdateLocationInput, CreateItemInput, AdjustStockInput, InventorySearchParams } from '@/types/inventory';

export const inventoryService = {
  listLocations: () =>
    api.get<ApiResponse<InventoryLocation[]>>('/inventory/locations').then((r) => r.data.data),

  createLocation: (data: CreateLocationInput) =>
    api.post<ApiResponse<InventoryLocation>>('/inventory/locations', data).then((r) => r.data.data),

  updateLocation: (id: string, data: UpdateLocationInput) =>
    api.patch<ApiResponse<InventoryLocation>>(`/inventory/locations/${id}`, data).then((r) => r.data.data),

  createItem: (data: CreateItemInput) =>
    api.post<ApiResponse<InventoryItem>>('/inventory/items', data).then((r) => r.data.data),

  listItems: (params?: InventorySearchParams) =>
    api.get<PaginatedResponse<InventoryItem>>('/inventory/items', { params }).then((r) => r.data),

  updateItem: (id: string, data: Partial<InventoryItem>) =>
    api.patch<ApiResponse<InventoryItem>>(`/inventory/items/${id}`, data).then((r) => r.data.data),

  adjustStock: (id: string, data: AdjustStockInput) =>
    api.post<ApiResponse<InventoryItem>>(`/inventory/items/${id}/adjust`, data).then((r) => r.data.data),
};
