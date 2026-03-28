import { useQuery } from '@tanstack/react-query';
import { paymentsService } from '@/services/payments.service';

export function usePayments(params?: { page?: number; limit?: number }) {
  return useQuery({ queryKey: ['payments', params], queryFn: () => paymentsService.list(params) });
}

export function usePayment(id: string) {
  return useQuery({ queryKey: ['payments', id], queryFn: () => paymentsService.get(id), enabled: !!id });
}
