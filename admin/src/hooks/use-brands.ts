import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { brandsService } from '@/services/brands.service';
import type { CreateBrandInput, UpdateBrandInput } from '@/types/brand';

export function useBrands() {
  return useQuery({ queryKey: ['brands'], queryFn: brandsService.list });
}

export function useCreateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBrandInput) => brandsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brands'] }),
  });
}

export function useUpdateBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateBrandInput }) => brandsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brands'] }),
  });
}

export function useDeleteBrand() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brandsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['brands'] }),
  });
}
