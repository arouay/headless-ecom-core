import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProductRepository } from '../../../src/modules/catalog/products/product.repository';
import { createMockPool, mockQuerySequence } from '../../helpers/mocks';
import { Pool } from 'pg';

// Mock the slug utility
vi.mock('../../../src/shared/utils/slug', () => ({
  generateSlug: vi.fn((name: string) => name.toLowerCase().replace(/\s+/g, '-')),
}));

// Mock pagination utility
vi.mock('../../../src/shared/utils/pagination', () => ({
  getOffset: vi.fn(({ page, limit }: { page: number; limit: number }) => (page - 1) * limit),
}));

describe('ProductRepository', () => {
  let pool: Pool;
  let repo: ProductRepository;

  const sampleProduct = {
    id: 'prod-1',
    name: 'Test Product',
    slug: 'test-product',
    description: 'A test product',
    short_description: 'Test',
    sku: 'TST-001',
    brand_id: null,
    status: 'active',
    is_featured: false,
    meta_title: null,
    meta_description: null,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(() => {
    pool = createMockPool();
    repo = new ProductRepository(pool);
  });

  describe('search', () => {
    it('should return paginated results with default filters', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '2' }] },
        { rows: [sampleProduct, { ...sampleProduct, id: 'prod-2' }] },
        // enrichProducts: variants, images, categories (no brands since brand_id is null)
        { rows: [] },
        { rows: [] },
        { rows: [] },
      );

      const result = await repo.search({ page: 1, limit: 20 });

      expect(result.total).toBe(2);
      expect(result.data).toHaveLength(2);
      // count + data + enrichProducts (variants, images, categories)
      expect(pool.query).toHaveBeenCalledTimes(5);
    });

    it('should build query with text search filter', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '1' }] },
        { rows: [sampleProduct] }
      );

      await repo.search({ q: 'test', page: 1, limit: 20 });

      const countCall = (pool.query as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(countCall[0]).toContain('search_vector');
      expect(countCall[1]).toContain('test');
      expect(countCall[1]).toContain('%test%');
    });

    it('should build query with category filter', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '1' }] },
        { rows: [sampleProduct] }
      );

      await repo.search({ category: 'electronics', page: 1, limit: 20 });

      const countCall = (pool.query as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(countCall[0]).toContain('product_categories');
      expect(countCall[1]).toContain('electronics');
    });

    it('should build query with brand filter', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '1' }] },
        { rows: [sampleProduct] }
      );

      await repo.search({ brand: 'acme', page: 1, limit: 20 });

      const countCall = (pool.query as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(countCall[0]).toContain('brands');
      expect(countCall[1]).toContain('acme');
    });

    it('should build query with price range filter', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '1' }] },
        { rows: [sampleProduct] }
      );

      await repo.search({ min_price: 10, max_price: 50, page: 1, limit: 20 });

      const countCall = (pool.query as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(countCall[0]).toContain('product_variants');
      expect(countCall[0]).toContain('pv.price >=');
      expect(countCall[0]).toContain('pv.price <=');
      expect(countCall[1]).toContain(10);
      expect(countCall[1]).toContain(50);
    });

    it('should always include active status condition', async () => {
      mockQuerySequence(pool,
        { rows: [{ count: '0' }] },
        { rows: [] }
      );

      await repo.search({ page: 1, limit: 20 });

      const countCall = (pool.query as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(countCall[0]).toContain("p.status = 'active'");
    });
  });

  describe('findBySlug', () => {
    it('should return product with relations when found', async () => {
      const variants = [{ id: 'var-1', product_id: 'prod-1', name: 'Default' }];
      const images = [{ id: 'img-1', product_id: 'prod-1', url: '/img.jpg' }];
      const attributes = [{ id: 'attr-1', product_id: 'prod-1', name: 'Color' }];
      const categories = [{ id: 'cat-1', name: 'Electronics', slug: 'electronics' }];

      mockQuerySequence(pool,
        // findBySlug - product lookup
        { rows: [sampleProduct] },
        // loadProductDetail - variants
        { rows: variants },
        // loadProductDetail - images
        { rows: images },
        // loadProductDetail - attributes
        { rows: attributes },
        // loadProductDetail - categories
        { rows: categories },
        // loadProductDetail - brand (no brand_id)
      );

      const result = await repo.findBySlug('test-product');

      expect(result).not.toBeNull();
      expect(result!.id).toBe('prod-1');
      expect(result!.variants).toEqual(variants);
      expect(result!.images).toEqual(images);
      expect(result!.attributes).toEqual(attributes);
      expect(result!.categories).toEqual(categories);
      expect(result!.brand).toBeNull();
    });

    it('should return null for missing slug', async () => {
      mockQuerySequence(pool, { rows: [] });

      const result = await repo.findBySlug('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should insert product and return it', async () => {
      mockQuerySequence(pool, { rows: [sampleProduct] });

      const input = {
        name: 'Test Product',
        sku: 'TST-001',
      };

      const result = await repo.create(input);

      expect(result).toEqual(sampleProduct);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO products'),
        expect.arrayContaining(['Test Product', 'test-product', 'TST-001'])
      );
    });

    it('should set categories when category_ids are provided', async () => {
      mockQuerySequence(pool,
        { rows: [{ ...sampleProduct, id: 'prod-new' }] },
        // DELETE from product_categories
        { rows: [] },
        // INSERT into product_categories
        { rows: [] }
      );

      await repo.create({
        name: 'Test Product',
        sku: 'TST-001',
        category_ids: ['cat-1', 'cat-2'],
      });

      expect(pool.query).toHaveBeenCalledTimes(3);
    });
  });

  describe('delete', () => {
    it('should return true when product deleted', async () => {
      mockQuerySequence(pool, { rows: [], rowCount: 1 });

      const result = await repo.delete('prod-1');

      expect(result).toBe(true);
      expect(pool.query).toHaveBeenCalledWith(
        'DELETE FROM products WHERE id = $1',
        ['prod-1']
      );
    });

    it('should return false when product not found', async () => {
      mockQuerySequence(pool, { rows: [], rowCount: 0 });

      const result = await repo.delete('nonexistent');

      expect(result).toBe(false);
    });
  });
});
