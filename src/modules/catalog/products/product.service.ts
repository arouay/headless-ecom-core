import { injectable, inject } from 'tsyringe';
import crypto from 'crypto';
import { DI_TOKENS } from '../../../container';
import { ProductRepository } from './product.repository';
import type { CacheManager } from '../../../shared/cache/cacheManager';
import { CacheKeys } from '../../../shared/cache/keys';
import { NotFoundError } from '../../../shared/errors/AppError';
import type { EventBus } from '../../../shared/events/eventBus';
import { EventTypes } from '../../../shared/events/eventTypes';
import type { Product, ProductDetail, ProductVariant, ProductImage, ProductSearchParams } from './product.model';
import type {
  CreateProductInput,
  UpdateProductInput,
  CreateVariantInput,
  UpdateVariantInput,
  CreateImageInput,
  UpdateImageInput,
} from './product.validation';

const CACHE_TTL = 1800; // 30 minutes
const SEARCH_CACHE_TTL = 300; // 5 minutes

@injectable()
export class ProductService {
  constructor(
    @inject(ProductRepository) private repository: ProductRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  async search(params: ProductSearchParams): Promise<{ data: Product[]; total: number }> {
    const version = await this.cache.getVersion(CacheKeys.productsVersion());
    const hash = this.buildSearchHash(params, version);
    const cacheKey = CacheKeys.productsList(hash);

    return this.cache.getOrSet(cacheKey, SEARCH_CACHE_TTL, () => this.repository.search(params));
  }

  async findAll(params: ProductSearchParams): Promise<{ data: Product[]; total: number }> {
    return this.repository.findAll(params);
  }

  async getBySlug(slug: string): Promise<ProductDetail> {
    const product = await this.cache.getOrSet<ProductDetail | null>(CacheKeys.product(slug), CACHE_TTL, () =>
      this.repository.findBySlug(slug),
    );

    if (!product) {
      throw new NotFoundError('Product', slug);
    }

    return product;
  }

  async getById(id: string): Promise<ProductDetail> {
    const product = await this.cache.getOrSet<ProductDetail | null>(CacheKeys.productById(id), CACHE_TTL, () =>
      this.repository.findById(id),
    );

    if (!product) {
      throw new NotFoundError('Product', id);
    }

    return product;
  }

  async getVariantsBySlug(slug: string): Promise<ProductVariant[]> {
    // Ensure product exists
    const product = await this.repository.findBySlug(slug);
    if (!product) {
      throw new NotFoundError('Product', slug);
    }

    return this.repository.findVariantsByProductSlug(slug);
  }

  async create(data: CreateProductInput): Promise<Product> {
    const product = await this.repository.create(data);

    await this.invalidateProductListCache();

    this.eventBus.emit(EventTypes.PRODUCT_CREATED, {
      productId: product.id,
      name: product.name,
      slug: product.slug,
    });

    return product;
  }

  async update(id: string, data: UpdateProductInput): Promise<Product> {
    const product = await this.repository.update(id, data);
    if (!product) {
      throw new NotFoundError('Product', id);
    }

    await this.invalidateProductCache(product.slug, id);
    await this.invalidateProductListCache();

    this.eventBus.emit(EventTypes.PRODUCT_UPDATED, {
      productId: product.id,
      name: product.name,
      slug: product.slug,
    });

    return product;
  }

  async delete(id: string): Promise<void> {
    const product = await this.repository.findById(id);
    if (!product) {
      throw new NotFoundError('Product', id);
    }

    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Product', id);
    }

    await this.invalidateProductCache(product.slug, id);
    await this.invalidateProductListCache();

    this.eventBus.emit(EventTypes.PRODUCT_DELETED, {
      productId: id,
      name: product.name,
      slug: product.slug,
    });
  }

  async addVariant(productId: string, data: CreateVariantInput): Promise<ProductVariant> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const variant = await this.repository.addVariant(productId, data);
    await this.invalidateProductCache(product.slug, productId);

    return variant;
  }

  async updateVariant(productId: string, variantId: string, data: UpdateVariantInput): Promise<ProductVariant> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const variant = await this.repository.updateVariant(variantId, data);
    if (!variant) {
      throw new NotFoundError('Variant', variantId);
    }

    await this.invalidateProductCache(product.slug, productId);

    return variant;
  }

  async deleteVariant(productId: string, variantId: string): Promise<void> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const deleted = await this.repository.deleteVariant(variantId);
    if (!deleted) {
      throw new NotFoundError('Variant', variantId);
    }

    await this.invalidateProductCache(product.slug, productId);
  }

  async addImage(productId: string, data: CreateImageInput): Promise<ProductImage> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const image = await this.repository.addImage(productId, data);
    await this.invalidateProductCache(product.slug, productId);

    return image;
  }

  async updateImage(productId: string, imageId: string, data: UpdateImageInput): Promise<ProductImage> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const image = await this.repository.updateImage(productId, imageId, data);
    if (!image) {
      throw new NotFoundError('Image', imageId);
    }

    await this.invalidateProductCache(product.slug, productId);

    return image;
  }

  async deleteImage(productId: string, imageId: string): Promise<void> {
    const product = await this.repository.findById(productId);
    if (!product) {
      throw new NotFoundError('Product', productId);
    }

    const deleted = await this.repository.deleteImage(imageId);
    if (!deleted) {
      throw new NotFoundError('Image', imageId);
    }

    await this.invalidateProductCache(product.slug, productId);
  }

  private buildSearchHash(params: ProductSearchParams, version: number): string {
    const key = JSON.stringify({ ...params, v: version });
    return crypto.createHash('md5').update(key).digest('hex');
  }

  private async invalidateProductCache(slug: string, id: string): Promise<void> {
    await Promise.all([this.cache.del(CacheKeys.product(slug)), this.cache.del(CacheKeys.productById(id))]);
  }

  private async invalidateProductListCache(): Promise<void> {
    await this.cache.incrementVersion(CacheKeys.productsVersion());
  }
}
