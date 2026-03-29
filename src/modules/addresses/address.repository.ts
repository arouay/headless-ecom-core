import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import type { UUID } from '../../shared/types/common';
import type { Address } from './address.model';
import type { CreateAddressInput, UpdateAddressInput } from './address.validation';

@injectable()
export class AddressRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findByCustomerId(customerId: UUID): Promise<Address[]> {
    const { rows } = await this.pool.query(
      `SELECT * FROM addresses WHERE customer_id = $1 ORDER BY is_default DESC, created_at DESC`,
      [customerId],
    );
    return rows;
  }

  async findById(id: UUID): Promise<Address | null> {
    const { rows } = await this.pool.query(`SELECT * FROM addresses WHERE id = $1`, [id]);
    return rows[0] || null;
  }

  async create(customerId: UUID, data: CreateAddressInput): Promise<Address> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      if (data.is_default) {
        await client.query(`UPDATE addresses SET is_default = false WHERE customer_id = $1 AND type = $2`, [
          customerId,
          data.type,
        ]);
      }

      const { rows } = await client.query(
        `INSERT INTO addresses (customer_id, type, first_name, last_name, company, address_line1, address_line2, city, province, postal_code, country_code, phone, is_default)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         RETURNING *`,
        [
          customerId,
          data.type,
          data.first_name,
          data.last_name,
          data.company || null,
          data.address_line1,
          data.address_line2 || null,
          data.city,
          data.province,
          data.postal_code,
          data.country_code,
          data.phone || null,
          data.is_default,
        ],
      );

      await client.query('COMMIT');
      return rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async update(id: UUID, customerId: UUID, data: UpdateAddressInput): Promise<Address | null> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');

      if (data.is_default) {
        const type = data.type;
        // If type is being changed, unset defaults for new type; otherwise unset for current type
        if (type) {
          await client.query(`UPDATE addresses SET is_default = false WHERE customer_id = $1 AND type = $2`, [
            customerId,
            type,
          ]);
        } else {
          await client.query(
            `UPDATE addresses SET is_default = false WHERE customer_id = $1 AND type = (SELECT type FROM addresses WHERE id = $2)`,
            [customerId, id],
          );
        }
      }

      const fields: string[] = [];
      const params: unknown[] = [];
      let paramIdx = 1;

      const updatableFields: (keyof UpdateAddressInput)[] = [
        'type',
        'first_name',
        'last_name',
        'company',
        'address_line1',
        'address_line2',
        'city',
        'province',
        'postal_code',
        'country_code',
        'phone',
        'is_default',
      ];

      for (const field of updatableFields) {
        if (data[field] !== undefined) {
          fields.push(`${field} = $${paramIdx++}`);
          params.push(data[field]);
        }
      }

      if (fields.length === 0) {
        await client.query('COMMIT');
        return this.findById(id);
      }

      fields.push(`updated_at = NOW()`);
      params.push(id);

      const { rows } = await client.query(
        `UPDATE addresses SET ${fields.join(', ')} WHERE id = $${paramIdx} RETURNING *`,
        params,
      );

      await client.query('COMMIT');
      return rows[0] || null;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  async delete(id: UUID): Promise<boolean> {
    const result = await this.pool.query(`DELETE FROM addresses WHERE id = $1`, [id]);
    return (result.rowCount ?? 0) > 0;
  }

  async findDefault(customerId: UUID, type: 'shipping' | 'billing'): Promise<Address | null> {
    const { rows } = await this.pool.query(
      `SELECT * FROM addresses WHERE customer_id = $1 AND type = $2 AND is_default = true`,
      [customerId, type],
    );
    return rows[0] || null;
  }
}
