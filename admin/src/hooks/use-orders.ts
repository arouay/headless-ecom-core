import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ordersService } from '@/services/orders.service';
import type { UpdateOrderStatusInput, RefundOrderInput, OrderSearchParams } from '@/types/order';

export function useOrders(params?: OrderSearchParams) {
  return useQuery({ queryKey: ['orders', params], queryFn: () => ordersService.list(params) });
}

export function useOrder(id: string) {
  return useQuery({ queryKey: ['orders', id], queryFn: () => ordersService.get(id), enabled: !!id });
}

export function useUpdateOrderStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateOrderStatusInput }) => ordersService.updateStatus(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['orders', id] });
    },
  });
}

export function useRefundOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RefundOrderInput }) => ordersService.refund(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['orders', id] });
    },
  });
}
