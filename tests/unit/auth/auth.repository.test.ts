import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthRepository } from '../../../src/modules/auth/auth.repository';
import { createMockPool, mockQuerySequence } from '../../helpers/mocks';
import { Pool } from 'pg';

describe('AuthRepository', () => {
  let pool: Pool;
  let repo: AuthRepository;

  beforeEach(() => {
    pool = createMockPool();
    repo = new AuthRepository(pool);
  });

  describe('findCustomerByEmail', () => {
    it('should return customer when found', async () => {
      const customer = {
        id: 'cust-1',
        email: 'john@example.com',
        password_hash: 'hashed',
        first_name: 'John',
        last_name: 'Doe',
        is_active: true,
      };
      mockQuerySequence(pool, { rows: [customer] });

      const result = await repo.findCustomerByEmail('john@example.com');

      expect(result).toEqual(customer);
      expect(pool.query).toHaveBeenCalledWith(
        'SELECT * FROM customers WHERE email = $1',
        ['john@example.com']
      );
    });

    it('should return null when customer not found', async () => {
      mockQuerySequence(pool, { rows: [] });

      const result = await repo.findCustomerByEmail('nobody@example.com');

      expect(result).toBeNull();
    });
  });

  describe('createCustomer', () => {
    it('should insert and return customer', async () => {
      const input = {
        email: 'jane@example.com',
        password_hash: 'hashed-pw',
        first_name: 'Jane',
        last_name: 'Smith',
        phone: '+1234567890',
      };
      const created = { id: 'cust-2', ...input, is_active: true };
      mockQuerySequence(pool, { rows: [created] });

      const result = await repo.createCustomer(input);

      expect(result).toEqual(created);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO customers'),
        [input.email, input.password_hash, input.first_name, input.last_name, input.phone]
      );
    });

    it('should pass null for missing phone', async () => {
      const input = {
        email: 'jane@example.com',
        password_hash: 'hashed-pw',
        first_name: 'Jane',
        last_name: 'Smith',
      };
      const created = { id: 'cust-3', ...input, phone: null, is_active: true };
      mockQuerySequence(pool, { rows: [created] });

      const result = await repo.createCustomer(input);

      expect(result).toEqual(created);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO customers'),
        [input.email, input.password_hash, input.first_name, input.last_name, null]
      );
    });
  });

  describe('findRefreshToken', () => {
    it('should return token when valid and not revoked', async () => {
      const token = {
        id: 'tok-1',
        user_id: 'cust-1',
        user_type: 'customer',
        token_hash: 'abc123',
        expires_at: new Date(Date.now() + 86400000),
        revoked: false,
      };
      mockQuerySequence(pool, { rows: [token] });

      const result = await repo.findRefreshToken('abc123');

      expect(result).toEqual(token);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('WHERE token_hash = $1 AND revoked = false AND expires_at > NOW()'),
        ['abc123']
      );
    });

    it('should return null when token not found or revoked', async () => {
      mockQuerySequence(pool, { rows: [] });

      const result = await repo.findRefreshToken('invalid-hash');

      expect(result).toBeNull();
    });
  });

  describe('revokeRefreshToken', () => {
    it('should update revoked flag to true', async () => {
      mockQuerySequence(pool, { rows: [], rowCount: 1 });

      await repo.revokeRefreshToken('tok-1');

      expect(pool.query).toHaveBeenCalledWith(
        'UPDATE refresh_tokens SET revoked = true WHERE id = $1',
        ['tok-1']
      );
    });
  });

  describe('findCustomerById', () => {
    it('should return customer by id', async () => {
      const customer = {
        id: 'cust-1',
        email: 'john@example.com',
        password_hash: 'hashed',
        first_name: 'John',
        last_name: 'Doe',
        is_active: true,
      };
      mockQuerySequence(pool, { rows: [customer] });

      const result = await repo.findCustomerById('cust-1');

      expect(result).toEqual(customer);
      expect(pool.query).toHaveBeenCalledWith(
        'SELECT * FROM customers WHERE id = $1',
        ['cust-1']
      );
    });

    it('should return null when id not found', async () => {
      mockQuerySequence(pool, { rows: [] });

      const result = await repo.findCustomerById('nonexistent');

      expect(result).toBeNull();
    });
  });

  describe('createRefreshToken', () => {
    it('should insert and return refresh token', async () => {
      const expiresAt = new Date(Date.now() + 86400000);
      const token = {
        id: 'tok-new',
        user_id: 'cust-1',
        user_type: 'customer',
        token_hash: 'hash123',
        expires_at: expiresAt,
        revoked: false,
      };
      mockQuerySequence(pool, { rows: [token] });

      const result = await repo.createRefreshToken('cust-1', 'customer', 'hash123', expiresAt);

      expect(result).toEqual(token);
      expect(pool.query).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO refresh_tokens'),
        ['cust-1', 'customer', 'hash123', expiresAt]
      );
    });
  });

  describe('revokeAllUserTokens', () => {
    it('should revoke all tokens for a given user', async () => {
      mockQuerySequence(pool, { rows: [], rowCount: 3 });

      await repo.revokeAllUserTokens('cust-1', 'customer');

      expect(pool.query).toHaveBeenCalledWith(
        'UPDATE refresh_tokens SET revoked = true WHERE user_id = $1 AND user_type = $2 AND revoked = false',
        ['cust-1', 'customer']
      );
    });
  });
});
