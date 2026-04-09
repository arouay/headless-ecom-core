import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID } from '../../shared/types/common';
import type { Wishlist, WishlistWithItems, WishlistItem, WishlistItemWithProduct } from './wishlist.model';

@injectable()
export class WishlistRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findByCustomerId(customerId: UUID): Promise<WishlistWithItems[]> {
    const { rows: wishlists } = await this.pool.query(
      `SELECT * FROM wishlists WHERE customer_id = $1 ORDER BY created_at DESC`,
      [customerId],
    );
    if (wishlists.length === 0) return [];

    const wishlistIds = wishlists.map((w: Wishlist) => w.id);
    const { rows: items } = await this.pool.query(
      `SELECT wi.*,
              p.name AS product_name,
              p.slug AS product_slug,
              pi.url AS primary_image_url,
              pv.price AS variant_price
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = true
       LEFT JOIN product_variants pv ON pv.id = wi.variant_id
       WHERE wi.wishlist_id = ANY($1)
       ORDER BY wi.created_at DESC`,
      [wishlistIds],
    );

    const itemsByWishlist = new Map<string, WishlistItemWithProduct[]>();
    for (const item of items) {
      const list = itemsByWishlist.get(item.wishlist_id) ?? [];
      list.push(item);
      itemsByWishlist.set(item.wishlist_id, list);
    }

    return wishlists.map((w: Wishlist) => ({
      ...w,
      items: itemsByWishlist.get(w.id) ?? [],
    }));
  }

  async findByIdWithItems(id: UUID): Promise<WishlistWithItems | null> {
    const wishlistResult = await this.pool.query(`SELECT * FROM wishlists WHERE id = $1`, [id]);
    if (wishlistResult.rows.length === 0) return null;

    const wishlist = wishlistResult.rows[0];

    const { rows: items } = await this.pool.query(
      `SELECT wi.*,
              p.name AS product_name,
              p.slug AS product_slug,
              pi.url AS primary_image_url,
              pv.price AS variant_price
       FROM wishlist_items wi
       JOIN products p ON p.id = wi.product_id
       LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.is_primary = true
       LEFT JOIN product_variants pv ON pv.id = wi.variant_id
       WHERE wi.wishlist_id = $1
       ORDER BY wi.created_at DESC`,
      [id],
    );

    return { ...wishlist, items };
  }

  async create(customerId: UUID, name?: string): Promise<Wishlist> {
    const { rows } = await this.pool.query(`INSERT INTO wishlists (customer_id, name) VALUES ($1, $2) RETURNING *`, [
      customerId,
      name || 'My Wishlist',
    ]);
    return rows[0];
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM wishlists WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async addItem(wishlistId: UUID, productId: UUID, variantId?: UUID): Promise<WishlistItem> {
    const { rows } = await this.pool.query(
      `INSERT INTO wishlist_items (wishlist_id, product_id, variant_id)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [wishlistId, productId, variantId || null],
    );
    return rows[0];
  }

  async removeItem(itemId: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM wishlist_items WHERE id = $1`, [itemId]);
    return (result.rowCount ?? 0) > 0;
  }

  async findItemById(itemId: UUID): Promise<WishlistItem | null> {
    const { rows } = await this.pool.query(`SELECT * FROM wishlist_items WHERE id = $1`, [itemId]);
    return rows[0] || null;
  }

  async isOwner(wishlistId: UUID, customerId: UUID): Promise<boolean> {
    const { rows } = await this.pool.query(`SELECT 1 FROM wishlists WHERE id = $1 AND customer_id = $2`, [
      wishlistId,
      customerId,
    ]);
    return rows.length > 0;
  }
}
