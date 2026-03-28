import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customersService } from '@/services/customers.service';
import type { UpdateCustomerInput, CustomerSearchParams } from '@/types/customer';

export function useCustomers(params?: CustomerSearchParams) {
  return useQuery({ queryKey: ['customers', params], queryFn: () => customersService.list(params) });
}

export function useCustomer(id: string) {
  return useQuery({ queryKey: ['customers', id], queryFn: () => customersService.get(id), enabled: !!id });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateCustomerInput }) => customersService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['customers'] }),
  });
}
