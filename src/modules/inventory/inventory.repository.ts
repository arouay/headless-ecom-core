import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { InventoryLocation, InventoryItem, StockAdjustment } from './inventory.model';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { getOffset, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class InventoryRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // --- Locations ---

  async findAllLocations(): Promise<InventoryLocation[]> {
    const { rows } = await this.pool.query<InventoryLocation>(
      `SELECT * FROM inventory_locations ORDER BY name ASC`
    );
    return rows;
  }

  async findLocationById(id: UUID): Promise<InventoryLocation | null> {
    const { rows } = await this.pool.query<InventoryLocation>(
      `SELECT * FROM inventory_locations WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createLocation(data: {
    name: string;
    address?: string;
    city?: string;
    country?: string;
    is_active?: boolean;
  }): Promise<InventoryLocation> {
    const { rows } = await this.pool.query<InventoryLocation>(
      `INSERT INTO inventory_locations (name, address, city, country, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.name,
        data.address || null,
        data.city || null,
        data.country || null,
        data.is_active ?? true,
      ]
    );
    return rows[0];
  }

  async updateLocation(
    id: UUID,
    data: Partial<{
      name: string;
      address: string | null;
      city: string | null;
      country: string | null;
      is_active: boolean;
    }>
  ): Promise<InventoryLocation | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.address !== undefined) {
      fields.push(`address = $${paramIndex++}`);
      params.push(data.address);
    }
    if (data.city !== undefined) {
      fields.push(`city = $${paramIndex++}`);
      params.push(data.city);
    }
    if (data.country !== undefined) {
      fields.push(`country = $${paramIndex++}`);
      params.push(data.country);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return this.findLocationById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<InventoryLocation>(
      `UPDATE inventory_locations SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  // --- Items ---

  async findAllItems(
    filters: {
      variantId?: UUID;
      locationId?: UUID;
      lowStock?: boolean;
    },
    pagination: PaginationParams
  ): Promise<PaginatedResult<InventoryItem>> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.variantId) {
      conditions.push(`ii.variant_id = $${paramIndex++}`);
      params.push(filters.variantId);
    }
    if (filters.locationId) {
      conditions.push(`ii.location_id = $${paramIndex++}`);
      params.push(filters.locationId);
    }
    if (filters.lowStock) {
      conditions.push(`ii.quantity <= ii.low_stock_threshold`);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows: countRows } = await this.pool.query(
      `SELECT COUNT(*) AS total FROM inventory_items ii ${whereClause}`,
      params
    );
    const total = parseInt(countRows[0].total, 10);

    const { rows } = await this.pool.query<InventoryItem>(
      `SELECT ii.*,
              pv.sku AS variant_sku,
              pv.name AS variant_name,
              p.name AS product_name,
              il.name AS location_name
       FROM inventory_items ii
       LEFT JOIN product_variants pv ON pv.id = ii.variant_id
       LEFT JOIN products p ON p.id = pv.product_id
       LEFT JOIN inventory_locations il ON il.id = ii.location_id
       ${whereClause}
       ORDER BY ii.created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, pagination.limit, offset]
    );

    return buildPaginatedResult(rows, total, pagination);
  }

  async findItemById(id: UUID): Promise<InventoryItem | null> {
    const { rows } = await this.pool.query<InventoryItem>(
      `SELECT * FROM inventory_items WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async findItemsByVariantId(variantId: UUID): Promise<InventoryItem[]> {
    const { rows } = await this.pool.query<InventoryItem>(
      `SELECT * FROM inventory_items WHERE variant_id = $1`,
      [variantId]
    );
    return rows;
  }

  async createItem(data: {
    variant_id: UUID;
    location_id: UUID;
    quantity: number;
    reserved?: number;
    low_stock_threshold?: number;
  }): Promise<InventoryItem> {
    const { rows } = await this.pool.query<InventoryItem>(
      `INSERT INTO inventory_items (variant_id, location_id, quantity, reserved, low_stock_threshold)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        data.variant_id,
        data.location_id,
        data.quantity,
        data.reserved ?? 0,
        data.low_stock_threshold ?? 10,
      ]
    );
    return rows[0];
  }

  async updateItem(
    id: UUID,
    data: Partial<{
      quantity: number;
      reserved: number;
      low_stock_threshold: number;
    }>
  ): Promise<InventoryItem | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.quantity !== undefined) {
      fields.push(`quantity = $${paramIndex++}`);
      params.push(data.quantity);
    }
    if (data.reserved !== undefined) {
      fields.push(`reserved = $${paramIndex++}`);
      params.push(data.reserved);
    }
    if (data.low_stock_threshold !== undefined) {
      fields.push(`low_stock_threshold = $${paramIndex++}`);
      params.push(data.low_stock_threshold);
    }

    if (fields.length === 0) return this.findItemById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<InventoryItem>(
      `UPDATE inventory_items SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async adjustQuantity(id: UUID, delta: number): Promise<InventoryItem | null> {
    const { rows } = await this.pool.query<InventoryItem>(
      `UPDATE inventory_items
       SET quantity = quantity + $2, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, delta]
    );
    return rows[0] || null;
  }

  async createAdjustment(data: {
    inventory_item_id: UUID;
    delta: number;
    reason?: string;
    adjusted_by?: UUID;
  }): Promise<StockAdjustment> {
    const { rows } = await this.pool.query<StockAdjustment>(
      `INSERT INTO stock_adjustments (inventory_item_id, delta, reason, adjusted_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.inventory_item_id, data.delta, data.reason || null, data.adjusted_by || null]
    );
    return rows[0];
  }

  async getTotalStock(variantId: UUID): Promise<number> {
    const { rows } = await this.pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(quantity - reserved), 0) AS total
       FROM inventory_items
       WHERE variant_id = $1`,
      [variantId]
    );
    return parseInt(rows[0].total, 10);
  }

  async findLowStockItems(): Promise<InventoryItem[]> {
    const { rows } = await this.pool.query<InventoryItem>(
      `SELECT * FROM inventory_items
       WHERE quantity <= low_stock_threshold
       ORDER BY quantity ASC`
    );
    return rows;
  }
}
