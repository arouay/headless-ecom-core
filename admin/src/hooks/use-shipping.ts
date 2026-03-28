import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shippingService } from '@/services/shipping.service';
import type { CreateShipmentInput, UpdateShipmentInput, CreateZoneInput, UpdateZoneInput, CreateRateInput, UpdateRateInput } from '@/types/shipping';

export function useShipments() {
  return useQuery({ queryKey: ['shipments'], queryFn: shippingService.listShipments });
}

export function useCreateShipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateShipmentInput) => shippingService.createShipment(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipments'] }),
  });
}

export function useUpdateShipment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateShipmentInput }) => shippingService.updateShipment(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipments'] }),
  });
}

export function useShippingZones() {
  return useQuery({ queryKey: ['shipping-zones'], queryFn: shippingService.listZones });
}

export function useCreateZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateZoneInput) => shippingService.createZone(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipping-zones'] }),
  });
}

export function useUpdateZone() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateZoneInput }) => shippingService.updateZone(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipping-zones'] }),
  });
}

export function useShippingRates(zoneId: string) {
  return useQuery({
    queryKey: ['shipping-rates', zoneId],
    queryFn: () => shippingService.listRates(zoneId),
    enabled: !!zoneId,
  });
}

export function useCreateRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ zoneId, data }: { zoneId: string; data: CreateRateInput }) => shippingService.createRate(zoneId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipping-rates'] }),
  });
}

export function useUpdateRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRateInput }) => shippingService.updateRate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipping-rates'] }),
  });
}

export function useDeleteRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => shippingService.deleteRate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shipping-rates'] }),
  });
}
