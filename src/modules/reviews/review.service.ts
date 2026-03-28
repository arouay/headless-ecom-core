import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import { ReviewRepository } from './review.repository';
import { CacheManager } from '../../shared/cache/cacheManager';
import { CacheKeys } from '../../shared/cache/keys';
import { UUID, PaginationParams } from '../../shared/types/common';
import { ProductReview, ReviewSummary } from './review.model';
import { CreateReviewInput, UpdateReviewInput } from './review.validation';
import { NotFoundError, ConflictError, ForbiddenError } from '../../shared/errors/AppError';

@injectable()
export class ReviewService {
  constructor(
    @inject(ReviewRepository) private repo: ReviewRepository,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager
  ) {}

  async create(
    customerId: UUID,
    data: CreateReviewInput
  ): Promise<ProductReview> {
    // Check for duplicate review
    const existing = await this.repo.findAll(
      { productId: data.product_id },
      { page: 1, limit: 1 }
    );
    const duplicate = existing.data.find(
      (r) => r.customer_id === customerId
    );
    if (duplicate) {
      throw new ConflictError('You have already reviewed this product');
    }

    const isVerified = await this.repo.isVerifiedPurchase(customerId, data.product_id);

    return this.repo.create({
      product_id: data.product_id,
      customer_id: customerId,
      title: data.title,
      body: data.body,
      rating: data.rating,
      is_verified_purchase: isVerified,
    });
  }

  async update(
    reviewId: UUID,
    customerId: UUID,
    data: UpdateReviewInput
  ): Promise<ProductReview> {
    const review = await this.repo.findById(reviewId);
    if (!review) {
      throw new NotFoundError('Review', reviewId);
    }
    if (review.customer_id !== customerId) {
      throw new ForbiddenError('You can only edit your own reviews');
    }

    const updated = await this.repo.update(reviewId, data);
    return updated!;
  }

  async delete(reviewId: UUID, customerId: UUID): Promise<void> {
    const review = await this.repo.findById(reviewId);
    if (!review) {
      throw new NotFoundError('Review', reviewId);
    }
    if (review.customer_id !== customerId) {
      throw new ForbiddenError('You can only delete your own reviews');
    }

    await this.repo.delete(reviewId);
    await this.cache.del(CacheKeys.reviewSummary(review.product_id));
  }

  async getByProduct(
    productId: UUID,
    pagination: PaginationParams
  ): Promise<{ data: ProductReview[]; total: number }> {
    return this.repo.findByProductId(productId, pagination);
  }

  async getSummary(productId: UUID): Promise<ReviewSummary> {
    return this.cache.getOrSet(
      CacheKeys.reviewSummary(productId),
      600, // 10 minutes
      () => this.repo.getSummary(productId)
    );
  }

  async moderate(
    reviewId: UUID,
    status: 'approved' | 'rejected',
    _adminId?: UUID
  ): Promise<ProductReview> {
    const review = await this.repo.findById(reviewId);
    if (!review) {
      throw new NotFoundError('Review', reviewId);
    }

    const updated = await this.repo.updateStatus(reviewId, status);
    await this.cache.del(CacheKeys.reviewSummary(review.product_id));

    return updated!;
  }

  async listAll(
    filters: { status?: string; productId?: string },
    pagination: PaginationParams
  ): Promise<{ data: ProductReview[]; total: number }> {
    return this.repo.findAll(filters, pagination);
  }
}
