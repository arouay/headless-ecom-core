import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthService } from '../../../src/modules/auth/auth.service';
import { AuthRepository } from '../../../src/modules/auth/auth.repository';
import { createMockEventBus } from '../../helpers/mocks';
import { ConflictError, UnauthorizedError } from '../../../src/shared/errors/AppError';
import { EventTypes } from '../../../src/shared/events/eventTypes';
import { EventBus } from '../../../src/shared/events/eventBus';

// Mock the container to prevent database initialization
vi.mock('../../../src/container', () => ({
  DI_TOKENS: {
    Pool: Symbol('Pool'),
    Redis: Symbol('Redis'),
    CacheManager: Symbol('CacheManager'),
    EventBus: Symbol('EventBus'),
  },
  container: {},
}));

// Mock the crypto utilities
vi.mock('../../../src/shared/utils/crypto', () => ({
  hashPassword: vi.fn().mockResolvedValue('hashed-password'),
  verifyPassword: vi.fn().mockResolvedValue(true),
  generateToken: vi.fn().mockReturnValue('raw-refresh-token'),
  hashToken: vi.fn().mockReturnValue('hashed-refresh-token'),
}));

// Mock jsonwebtoken
vi.mock('jsonwebtoken', () => ({
  default: {
    sign: vi.fn().mockReturnValue('mock-access-token'),
  },
}));

// Mock config
vi.mock('../../../src/config', () => ({
  config: {
    jwt: {
      accessSecret: 'test-secret',
      accessExpiry: '15m',
      refreshExpiryDays: 7,
      adminRefreshExpiryDays: 1,
    },
  },
}));

import { verifyPassword } from '../../../src/shared/utils/crypto';

function createMockRepo(): AuthRepository {
  return {
    findCustomerByEmail: vi.fn(),
    findCustomerById: vi.fn(),
    createCustomer: vi.fn(),
    findAdminByEmail: vi.fn(),
    findAdminById: vi.fn(),
    createRefreshToken: vi.fn().mockResolvedValue({
      id: 'rt-1',
      user_id: 'cust-1',
      user_type: 'customer',
      token_hash: 'hashed-refresh-token',
      expires_at: new Date(),
      revoked: false,
    }),
    findRefreshToken: vi.fn(),
    revokeRefreshToken: vi.fn().mockResolvedValue(undefined),
    revokeAllUserTokens: vi.fn().mockResolvedValue(undefined),
    createPasswordReset: vi.fn(),
    findPasswordReset: vi.fn(),
    markPasswordResetUsed: vi.fn(),
    updateCustomerPassword: vi.fn(),
    updateAdminLastLogin: vi.fn(),
  } as unknown as AuthRepository;
}

describe('AuthService', () => {
  let service: AuthService;
  let repo: ReturnType<typeof createMockRepo>;
  let eventBus: EventBus;

  const mockCustomer = {
    id: 'cust-1',
    email: 'john@example.com',
    password_hash: 'hashed-password',
    first_name: 'John',
    last_name: 'Doe',
    phone: '+1234567890',
    is_active: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    eventBus = createMockEventBus();
    service = new AuthService(repo as any, eventBus);
  });

  describe('registerCustomer', () => {
    it('should create customer, generate tokens, and emit event', async () => {
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      (repo.createCustomer as ReturnType<typeof vi.fn>).mockResolvedValue(mockCustomer);

      const result = await service.registerCustomer({
        email: 'john@example.com',
        password: 'Password123!',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890',
      });

      expect(result.customer).toEqual({
        id: 'cust-1',
        email: 'john@example.com',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890',
      });
      expect(result.tokens).toHaveProperty('accessToken');
      expect(result.tokens).toHaveProperty('refreshToken');
      expect(repo.createCustomer).toHaveBeenCalledWith({
        email: 'john@example.com',
        password_hash: 'hashed-password',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890',
      });
      expect(eventBus.emit).toHaveBeenCalledWith(EventTypes.CUSTOMER_REGISTERED, {
        customerId: 'cust-1',
        email: 'john@example.com',
        firstName: 'John',
        lastName: 'Doe',
      });
    });

    it('should throw ConflictError for duplicate email', async () => {
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(mockCustomer);

      await expect(
        service.registerCustomer({
          email: 'john@example.com',
          password: 'Password123!',
          first_name: 'John',
          last_name: 'Doe',
        })
      ).rejects.toThrow(ConflictError);

      expect(repo.createCustomer).not.toHaveBeenCalled();
    });
  });

  describe('loginCustomer', () => {
    it('should return tokens for valid credentials', async () => {
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(mockCustomer);
      (verifyPassword as ReturnType<typeof vi.fn>).mockResolvedValue(true);

      const result = await service.loginCustomer('john@example.com', 'Password123!');

      expect(result.customer).toEqual({
        id: 'cust-1',
        email: 'john@example.com',
        first_name: 'John',
        last_name: 'Doe',
        phone: '+1234567890',
      });
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
    });

    it('should throw UnauthorizedError for wrong password', async () => {
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(mockCustomer);
      (verifyPassword as ReturnType<typeof vi.fn>).mockResolvedValue(false);

      await expect(
        service.loginCustomer('john@example.com', 'wrong-password')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for nonexistent email', async () => {
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(
        service.loginCustomer('nobody@example.com', 'Password123!')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for inactive customer', async () => {
      const inactiveCustomer = { ...mockCustomer, is_active: false };
      (repo.findCustomerByEmail as ReturnType<typeof vi.fn>).mockResolvedValue(inactiveCustomer);

      await expect(
        service.loginCustomer('john@example.com', 'Password123!')
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('refreshToken', () => {
    it('should rotate tokens when valid', async () => {
      const storedToken = {
        id: 'rt-1',
        user_id: 'cust-1',
        user_type: 'customer',
        token_hash: 'hashed-refresh-token',
        expires_at: new Date(Date.now() + 86400000),
        revoked: false,
      };
      (repo.findRefreshToken as ReturnType<typeof vi.fn>).mockResolvedValue(storedToken);
      (repo.findCustomerById as ReturnType<typeof vi.fn>).mockResolvedValue(mockCustomer);

      const result = await service.refreshToken('raw-refresh-token', 'customer');

      expect(repo.revokeRefreshToken).toHaveBeenCalledWith('rt-1');
      expect(result.accessToken).toBeDefined();
      expect(result.refreshToken).toBeDefined();
    });

    it('should throw UnauthorizedError for expired/revoked token', async () => {
      (repo.findRefreshToken as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(
        service.refreshToken('invalid-token', 'customer')
      ).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError for mismatched user type', async () => {
      const storedToken = {
        id: 'rt-1',
        user_id: 'cust-1',
        user_type: 'customer',
        token_hash: 'hashed-refresh-token',
        expires_at: new Date(Date.now() + 86400000),
        revoked: false,
      };
      (repo.findRefreshToken as ReturnType<typeof vi.fn>).mockResolvedValue(storedToken);

      await expect(
        service.refreshToken('raw-refresh-token', 'admin')
      ).rejects.toThrow(UnauthorizedError);
    });
  });

  describe('logout', () => {
    it('should revoke token when found', async () => {
      const storedToken = {
        id: 'rt-1',
        user_id: 'cust-1',
        user_type: 'customer',
        token_hash: 'hashed-refresh-token',
        expires_at: new Date(Date.now() + 86400000),
        revoked: false,
      };
      (repo.findRefreshToken as ReturnType<typeof vi.fn>).mockResolvedValue(storedToken);

      await service.logout('raw-refresh-token');

      expect(repo.revokeRefreshToken).toHaveBeenCalledWith('rt-1');
    });

    it('should not throw when token not found', async () => {
      (repo.findRefreshToken as ReturnType<typeof vi.fn>).mockResolvedValue(null);

      await expect(service.logout('unknown-token')).resolves.toBeUndefined();
      expect(repo.revokeRefreshToken).not.toHaveBeenCalled();
    });
  });
});
