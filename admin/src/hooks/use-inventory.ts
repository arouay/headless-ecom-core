import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { inventoryService } from '@/services/inventory.service';
import type { CreateLocationInput, UpdateLocationInput, AdjustStockInput, InventorySearchParams } from '@/types/inventory';

export function useLocations() {
  return useQuery({ queryKey: ['inventory-locations'], queryFn: inventoryService.listLocations });
}

export function useCreateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateLocationInput) => inventoryService.createLocation(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory-locations'] }),
  });
}

export function useUpdateLocation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLocationInput }) => inventoryService.updateLocation(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory-locations'] }),
  });
}

export function useInventoryItems(params?: InventorySearchParams) {
  return useQuery({ queryKey: ['inventory-items', params], queryFn: () => inventoryService.listItems(params) });
}

export function useAdjustStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: AdjustStockInput }) => inventoryService.adjustStock(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory-items'] }),
  });
}
