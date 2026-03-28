import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { ShippingZone, ShippingRate, Shipment, ShipmentStatus } from './shipping.model';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { getOffset, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class ShippingRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  // --- Zones ---

  async findAllZones(): Promise<ShippingZone[]> {
    const { rows } = await this.pool.query<ShippingZone>(
      `SELECT * FROM shipping_zones ORDER BY name ASC`
    );
    return rows;
  }

  async findZoneById(id: UUID): Promise<ShippingZone | null> {
    const { rows } = await this.pool.query<ShippingZone>(
      `SELECT * FROM shipping_zones WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createZone(data: {
    name: string;
    countries: string[];
    is_active?: boolean;
  }): Promise<ShippingZone> {
    const { rows } = await this.pool.query<ShippingZone>(
      `INSERT INTO shipping_zones (name, countries, is_active)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [data.name, data.countries, data.is_active ?? true]
    );
    return rows[0];
  }

  async updateZone(
    id: UUID,
    data: Partial<{ name: string; countries: string[]; is_active: boolean }>
  ): Promise<ShippingZone | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.countries !== undefined) {
      fields.push(`countries = $${paramIndex++}`);
      params.push(data.countries);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return this.findZoneById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<ShippingZone>(
      `UPDATE shipping_zones SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async findZoneByCountry(countryCode: string): Promise<ShippingZone | null> {
    const { rows } = await this.pool.query<ShippingZone>(
      `SELECT * FROM shipping_zones WHERE $1 = ANY(countries) AND is_active = true LIMIT 1`,
      [countryCode]
    );
    return rows[0] || null;
  }

  // --- Rates ---

  async findRatesByZoneId(zoneId: UUID): Promise<ShippingRate[]> {
    const { rows } = await this.pool.query<ShippingRate>(
      `SELECT * FROM shipping_rates WHERE zone_id = $1 ORDER BY min_weight_grams ASC`,
      [zoneId]
    );
    return rows;
  }

  async findRateById(id: UUID): Promise<ShippingRate | null> {
    const { rows } = await this.pool.query<ShippingRate>(
      `SELECT * FROM shipping_rates WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async createRate(
    zoneId: UUID,
    data: {
      name: string;
      min_weight_grams: number;
      max_weight_grams: number;
      price: number;
      estimated_days_min: number;
      estimated_days_max: number;
      is_active?: boolean;
    }
  ): Promise<ShippingRate> {
    const { rows } = await this.pool.query<ShippingRate>(
      `INSERT INTO shipping_rates (zone_id, name, min_weight_grams, max_weight_grams, price, estimated_days_min, estimated_days_max, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        zoneId,
        data.name,
        data.min_weight_grams,
        data.max_weight_grams,
        data.price,
        data.estimated_days_min,
        data.estimated_days_max,
        data.is_active ?? true,
      ]
    );
    return rows[0];
  }

  async updateRate(
    id: UUID,
    data: Partial<{
      name: string;
      min_weight_grams: number;
      max_weight_grams: number;
      price: number;
      estimated_days_min: number;
      estimated_days_max: number;
      is_active: boolean;
    }>
  ): Promise<ShippingRate | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      fields.push(`name = $${paramIndex++}`);
      params.push(data.name);
    }
    if (data.min_weight_grams !== undefined) {
      fields.push(`min_weight_grams = $${paramIndex++}`);
      params.push(data.min_weight_grams);
    }
    if (data.max_weight_grams !== undefined) {
      fields.push(`max_weight_grams = $${paramIndex++}`);
      params.push(data.max_weight_grams);
    }
    if (data.price !== undefined) {
      fields.push(`price = $${paramIndex++}`);
      params.push(data.price);
    }
    if (data.estimated_days_min !== undefined) {
      fields.push(`estimated_days_min = $${paramIndex++}`);
      params.push(data.estimated_days_min);
    }
    if (data.estimated_days_max !== undefined) {
      fields.push(`estimated_days_max = $${paramIndex++}`);
      params.push(data.estimated_days_max);
    }
    if (data.is_active !== undefined) {
      fields.push(`is_active = $${paramIndex++}`);
      params.push(data.is_active);
    }

    if (fields.length === 0) return this.findRateById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<ShippingRate>(
      `UPDATE shipping_rates SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }

  async deleteRate(id: UUID): Promise<boolean> {
    const result = await this.pool.query(
      `DELETE FROM shipping_rates WHERE id = $1`,
      [id]
    );
    return (result.rowCount ?? 0) > 0;
  }

  async findRateForWeight(zoneId: UUID, weightGrams: number): Promise<ShippingRate[]> {
    const { rows } = await this.pool.query<ShippingRate>(
      `SELECT * FROM shipping_rates
       WHERE zone_id = $1
         AND is_active = true
         AND min_weight_grams <= $2
         AND max_weight_grams >= $2
       ORDER BY price ASC`,
      [zoneId, weightGrams]
    );
    return rows;
  }

  // --- Shipments ---

  async findAllShipments(
    filters: {
      status?: string;
      orderId?: UUID;
      carrier?: string;
    },
    pagination: PaginationParams
  ): Promise<PaginatedResult<Shipment>> {
    const offset = getOffset(pagination);
    const conditions: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (filters.status) {
      conditions.push(`status = $${paramIndex++}`);
      params.push(filters.status);
    }
    if (filters.orderId) {
      conditions.push(`order_id = $${paramIndex++}`);
      params.push(filters.orderId);
    }
    if (filters.carrier) {
      conditions.push(`carrier = $${paramIndex++}`);
      params.push(filters.carrier);
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const { rows: countRows } = await this.pool.query(
      `SELECT COUNT(*) AS total FROM shipments ${whereClause}`,
      params
    );
    const total = parseInt(countRows[0].total, 10);

    const { rows } = await this.pool.query<Shipment>(
      `SELECT * FROM shipments ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${paramIndex++} OFFSET $${paramIndex++}`,
      [...params, pagination.limit, offset]
    );

    return buildPaginatedResult(rows, total, pagination);
  }

  async findShipmentByOrderId(orderId: UUID): Promise<Shipment | null> {
    const { rows } = await this.pool.query<Shipment>(
      `SELECT * FROM shipments WHERE order_id = $1 ORDER BY created_at DESC LIMIT 1`,
      [orderId]
    );
    return rows[0] || null;
  }

  async findShipmentById(id: UUID): Promise<Shipment | null> {
    const { rows } = await this.pool.query<Shipment>(
      `SELECT * FROM shipments WHERE id = $1`,
      [id]
    );
    return rows[0] || null;
  }

  async findShipmentByTrackingNumber(trackingNumber: string): Promise<Shipment | null> {
    const { rows } = await this.pool.query<Shipment>(
      `SELECT * FROM shipments WHERE tracking_number = $1`,
      [trackingNumber]
    );
    return rows[0] || null;
  }

  async createShipment(data: {
    order_id: UUID;
    carrier: string;
    tracking_number?: string;
    shipping_rate_id?: UUID;
    estimated_delivery?: string;
  }): Promise<Shipment> {
    const { rows } = await this.pool.query<Shipment>(
      `INSERT INTO shipments (order_id, carrier, tracking_number, shipping_rate_id, status, estimated_delivery)
       VALUES ($1, $2, $3, $4, 'pending', $5)
       RETURNING *`,
      [
        data.order_id,
        data.carrier,
        data.tracking_number || null,
        data.shipping_rate_id || null,
        data.estimated_delivery || null,
      ]
    );
    return rows[0];
  }

  async updateShipment(
    id: UUID,
    data: Partial<{
      carrier: string;
      tracking_number: string;
      status: ShipmentStatus;
      label_url: string;
      estimated_delivery: string;
      shipped_at: Date;
      delivered_at: Date;
    }>
  ): Promise<Shipment | null> {
    const fields: string[] = [];
    const params: unknown[] = [];
    let paramIndex = 1;

    if (data.carrier !== undefined) {
      fields.push(`carrier = $${paramIndex++}`);
      params.push(data.carrier);
    }
    if (data.tracking_number !== undefined) {
      fields.push(`tracking_number = $${paramIndex++}`);
      params.push(data.tracking_number);
    }
    if (data.status !== undefined) {
      fields.push(`status = $${paramIndex++}`);
      params.push(data.status);

      // Auto-set timestamps based on status
      if (data.status === 'in_transit' || data.status === 'picked_up') {
        fields.push(`shipped_at = COALESCE(shipped_at, NOW())`);
      }
      if (data.status === 'delivered') {
        fields.push(`delivered_at = NOW()`);
      }
    }
    if (data.label_url !== undefined) {
      fields.push(`label_url = $${paramIndex++}`);
      params.push(data.label_url);
    }
    if (data.estimated_delivery !== undefined) {
      fields.push(`estimated_delivery = $${paramIndex++}`);
      params.push(data.estimated_delivery);
    }

    if (fields.length === 0) return this.findShipmentById(id);

    fields.push(`updated_at = NOW()`);
    params.push(id);

    const { rows } = await this.pool.query<Shipment>(
      `UPDATE shipments SET ${fields.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      params
    );
    return rows[0] || null;
  }
}
