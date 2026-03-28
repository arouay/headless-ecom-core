import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductService } from '../../../src/modules/catalog/products/product.service';
import { ProductRepository } from '../../../src/modules/catalog/products/product.repository';
import { createMockCacheManager, createMockEventBus } from '../../helpers/mocks';
import { NotFoundError } from '../../../src/shared/errors/AppError';
import { EventTypes } from '../../../src/shared/events/eventTypes';
import { CacheManager } from '../../../src/shared/cache/cacheManager';
import { EventBus } from '../../../src/shared/events/eventBus';

function createMockRepo(): ProductRepository {
  return {
    search: vi.fn(),
    findAll: vi.fn(),
    findBySlug: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    addVariant: vi.fn(),
    updateVariant: vi.fn(),
    deleteVariant: vi.fn(),
    addImage: vi.fn(),
    deleteImage: vi.fn(),
    setCategories: vi.fn(),
    findVariantsByProductSlug: vi.fn(),
  } as unknown as ProductRepository;
}

describe('ProductService', () => {
  let service: ProductService;
  let repo: ReturnType<typeof createMockRepo>;
  let cache: CacheManager;
  let eventBus: EventBus;

  const sampleProduct = {
    id: 'prod-1',
    name: 'Test Product',
    slug: 'test-product',
    sku: 'TST-001',
    price: 29.99,
    status: 'active',
    is_featured: false,
    created_at: new Date(),
    updated_at: new Date(),
  };

  const sampleProductDetail = {
    ...sampleProduct,
    variants: [],
    images: [],
    attributes: [],
    categories: [],
    brand: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    cache = createMockCacheManager();
    eventBus = createMockEventBus();
    service = new ProductService(repo as any, cache, eventBus);
  });

  describe('getBySlug', () => {
    it('should return cached result when available', async () => {
      // Make getOrSet return a cached value without calling factory
      (cache.getOrSet as ReturnType<typeof vi.fn>).mockResolvedValue(sampleProductDetail);

      const result = await service.getBySlug('test-product');

      expect(result).toEqual(sampleProductDetail);
      expect(cache.getOrSet).toHaveBeenCalledWith(
        'product:test-product',
        1800,
        expect.any(Function)
      );
    });

    it('should fetch from repo when cache miss', async () => {
      // getOrSet calls the factory function (default mock behavior)
      (cache.getOrSet as ReturnType<typeof vi.fn>).mockImplementation(
        (_key: string, _ttl: number, factory: () => Promise<any>) => factory()
      );
      (repo.findBySlug as ReturnType<typeof vi.fn>).mockResolvedValue(sampleProductDetail);

      const result = await service.getBySlug('test-product');

      expect(result).toEqual(sampleProductDetail);
      expect(repo.findBySlug).toHaveBeenCalledWith('test-product');
    });

    it('should throw NotFoundError when not found', async () => {
      (cache.getOrSet as ReturnType<typeof vi.fn>).mockImplementation(
        (_key: string, _ttl: number, factory: () => Promise<any>) => factory()
      );
      (repo.findBySlug as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.getBySlug('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('search', () => {
    it('should use versioned cache key', async () => {
      const searchResult = { data: [sampleProduct], total: 1 };
      (cache.getVersion as ReturnType<typeof vi.fn>).mockResolvedValue(3);
      (cache.getOrSet as ReturnType<typeof vi.fn>).mockResolvedValue(searchResult);

      const params = { q: 'test', page: 1, limit: 20 };
      const result = await service.search(params);

      expect(result).toEqual(searchResult);
      expect(cache.getVersion).toHaveBeenCalledWith('products:list:version');
      expect(cache.getOrSet).toHaveBeenCalledWith(
        expect.stringContaining('products:list:'),
        300,
        expect.any(Function)
      );
    });
  });

  describe('create', () => {
    it('should create product, emit event, and invalidate cache', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(sampleProduct);

      const input = { name: 'Test Product', sku: 'TST-001', price: 29.99 };
      const result = await service.create(input);

      expect(result).toEqual(sampleProduct);
      expect(repo.create).toHaveBeenCalledWith(input);
      expect(cache.incrementVersion).toHaveBeenCalledWith('products:list:version');
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.PRODUCT_CREATED, {
        productId: 'prod-1',
        name: 'Test Product',
        slug: 'test-product',
      });
    });
  });

  describe('update', () => {
    it('should update product, emit event, and invalidate cache', async () => {
      const updatedProduct = { ...sampleProduct, name: 'Updated Product' };
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(updatedProduct);

      const result = await service.update('prod-1', { name: 'Updated Product' });

      expect(result).toEqual(updatedProduct);
      expect(repo.update).toHaveBeenCalledWith('prod-1', { name: 'Updated Product' });
      expect(cache.del).toHaveBeenCalledWith('product:test-product');
      expect(cache.del).toHaveBeenCalledWith('product:id:prod-1');
      expect(cache.incrementVersion).toHaveBeenCalledWith('products:list:version');
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.PRODUCT_UPDATED, {
        productId: 'prod-1',
        name: 'Updated Product',
        slug: 'test-product',
      });
    });

    it('should throw NotFoundError when product does not exist', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.update('nonexistent', { name: 'Updated' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('should delete product, emit event, and invalidate cache', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleProductDetail);
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(true);

      await service.delete('prod-1');

      expect(repo.delete).toHaveBeenCalledWith('prod-1');
      expect(cache.del).toHaveBeenCalledWith('product:test-product');
      expect(cache.del).toHaveBeenCalledWith('product:id:prod-1');
      expect(cache.incrementVersion).toHaveBeenCalledWith('products:list:version');
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.PRODUCT_DELETED, {
        productId: 'prod-1',
        name: 'Test Product',
        slug: 'test-product',
      });
    });

    it('should throw NotFoundError when product does not exist', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.delete('nonexistent')).rejects.toThrow(NotFoundError);
    });

    it('should throw NotFoundError when delete returns false', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sampleProductDetail);
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(false);

      await expect(service.delete('prod-1')).rejects.toThrow(NotFoundError);
    });
  });
});
