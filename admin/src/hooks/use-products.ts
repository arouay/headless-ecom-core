import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsService } from '@/services/products.service';
import type { CreateProductInput, UpdateProductInput, CreateVariantInput, UpdateVariantInput, CreateImageInput, UpdateImageInput, ProductSearchParams } from '@/types/product';

export function useProducts(params?: ProductSearchParams) {
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productsService.list(params),
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ['products', id],
    queryFn: () => productsService.get(id),
    enabled: !!id,
  });
}

export function useCreateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProductInput) => productsService.create(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useUpdateProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateProductInput }) => productsService.update(id, data),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['products', id] });
    },
  });
}

export function useDeleteProduct() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => productsService.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useAddVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: CreateVariantInput }) =>
      productsService.addVariant(productId, data),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}

export function useUpdateVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, variantId, data }: { productId: string; variantId: string; data: UpdateVariantInput }) =>
      productsService.updateVariant(productId, variantId, data),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}

export function useDeleteVariant() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, variantId }: { productId: string; variantId: string }) =>
      productsService.deleteVariant(productId, variantId),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}

export function useUpdateImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, imageId, data }: { productId: string; imageId: string; data: UpdateImageInput }) =>
      productsService.updateImage(productId, imageId, data),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}

export function useAddImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, data }: { productId: string; data: CreateImageInput }) =>
      productsService.addImage(productId, data),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}

export function useDeleteImage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ productId, imageId }: { productId: string; imageId: string }) =>
      productsService.deleteImage(productId, imageId),
    onSuccess: (_, { productId }) => qc.invalidateQueries({ queryKey: ['products', productId] }),
  });
}
