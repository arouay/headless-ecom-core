import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { marketsService } from '@/services/markets.service';
import type { CreateMarketInput, UpdateMarketInput, CreateTaxRateInput, UpdateTaxRateInput } from '@/types/market';

export function useMarkets() {
  return useQuery({ queryKey: ['markets'], queryFn: marketsService.list });
}

export function useCreateMarket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMarketInput) => marketsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['markets'] }),
  });
}

export function useUpdateMarket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateMarketInput }) => marketsService.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['markets'] }),
  });
}

export function useDeleteMarket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => marketsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['markets'] }),
  });
}

export function useTaxRates(marketId: string) {
  return useQuery({
    queryKey: ['tax-rates', marketId],
    queryFn: () => marketsService.listTaxRates(marketId),
    enabled: !!marketId,
  });
}

export function useCreateTaxRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ marketId, data }: { marketId: string; data: CreateTaxRateInput }) =>
      marketsService.createTaxRate(marketId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tax-rates'] }),
  });
}

export function useUpdateTaxRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateTaxRateInput }) =>
      marketsService.updateTaxRate(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tax-rates'] }),
  });
}

export function useDeleteTaxRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => marketsService.deleteTaxRate(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['tax-rates'] }),
  });
}
