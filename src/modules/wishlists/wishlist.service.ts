import { injectable, inject } from 'tsyringe';
import { WishlistRepository } from './wishlist.repository';
import { UUID } from '../../shared/types/common';
import { Wishlist, WishlistWithItems, WishlistItem } from './wishlist.model';
import { NotFoundError, ForbiddenError } from '../../shared/errors/AppError';

@injectable()
export class WishlistService {
  constructor(@inject(WishlistRepository) private repo: WishlistRepository) {}

  async getWishlists(customerId: UUID): Promise<Wishlist[]> {
    return this.repo.findByCustomerId(customerId);
  }

  async getWishlist(wishlistId: UUID, customerId: UUID): Promise<WishlistWithItems> {
    await this.verifyOwnership(wishlistId, customerId);

    const wishlist = await this.repo.findByIdWithItems(wishlistId);
    if (!wishlist) {
      throw new NotFoundError('Wishlist', wishlistId);
    }
    return wishlist;
  }

  async create(customerId: UUID, name?: string): Promise<Wishlist> {
    return this.repo.create(customerId, name);
  }

  async delete(wishlistId: UUID, customerId: UUID): Promise<void> {
    await this.verifyOwnership(wishlistId, customerId);
    await this.repo.delete(wishlistId);
  }

  async addItem(
    wishlistId: UUID,
    customerId: UUID,
    productId: UUID,
    variantId?: UUID
  ): Promise<WishlistItem> {
    await this.verifyOwnership(wishlistId, customerId);
    return this.repo.addItem(wishlistId, productId, variantId);
  }

  async removeItem(
    wishlistId: UUID,
    customerId: UUID,
    itemId: UUID
  ): Promise<void> {
    await this.verifyOwnership(wishlistId, customerId);

    const item = await this.repo.findItemById(itemId);
    if (!item) {
      throw new NotFoundError('Wishlist item', itemId);
    }
    if (item.wishlist_id !== wishlistId) {
      throw new NotFoundError('Wishlist item', itemId);
    }

    await this.repo.removeItem(itemId);
  }

  private async verifyOwnership(wishlistId: UUID, customerId: UUID): Promise<void> {
    const isOwner = await this.repo.isOwner(wishlistId, customerId);
    if (!isOwner) {
      throw new ForbiddenError('You do not have access to this wishlist');
    }
  }
}
