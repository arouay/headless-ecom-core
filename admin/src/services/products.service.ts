import api from '@/lib/axios';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  Product, CreateProductInput, UpdateProductInput,
  ProductVariant, CreateVariantInput, UpdateVariantInput,
  ProductImage, CreateImageInput, UpdateImageInput, ProductSearchParams,
} from '@/types/product';

export const productsService = {
  list: (params?: ProductSearchParams) =>
    api.get<PaginatedResponse<Product>>('/products', { params }).then((r) => r.data),

  get: (id: string) =>
    api.get<ApiResponse<Product>>(`/products/${id}`).then((r) => r.data.data),

  create: (data: CreateProductInput) =>
    api.post<ApiResponse<Product>>('/products', data).then((r) => r.data.data),

  update: (id: string, data: UpdateProductInput) =>
    api.patch<ApiResponse<Product>>(`/products/${id}`, data).then((r) => r.data.data),

  delete: (id: string) =>
    api.delete(`/products/${id}`),

  // Variants
  addVariant: (productId: string, data: CreateVariantInput) =>
    api.post<ApiResponse<ProductVariant>>(`/products/${productId}/variants`, data).then((r) => r.data.data),

  updateVariant: (productId: string, variantId: string, data: UpdateVariantInput) =>
    api.patch<ApiResponse<ProductVariant>>(`/products/${productId}/variants/${variantId}`, data).then((r) => r.data.data),

  deleteVariant: (productId: string, variantId: string) =>
    api.delete(`/products/${productId}/variants/${variantId}`),

  // Images
  addImage: (productId: string, data: CreateImageInput) =>
    api.post<ApiResponse<ProductImage>>(`/products/${productId}/images`, data).then((r) => r.data.data),

  updateImage: (productId: string, imageId: string, data: UpdateImageInput) =>
    api.patch<ApiResponse<ProductImage>>(`/products/${productId}/images/${imageId}`, data).then((r) => r.data.data),

  deleteImage: (productId: string, imageId: string) =>
    api.delete(`/products/${productId}/images/${imageId}`),
};
