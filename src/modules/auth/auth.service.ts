import { injectable, inject } from 'tsyringe';
import jwt from 'jsonwebtoken';
import { config } from '../../config';
import { DI_TOKENS } from '../../container';
import { AuthRepository } from './auth.repository';
import type { AuthTokens, CustomerPublic } from './auth.model';
import type { RegisterInput } from './auth.validation';
import type { UserType } from '../../shared/types/common';
import { ConflictError, UnauthorizedError, BadRequestError } from '../../shared/errors/AppError';
import { hashPassword, verifyPassword, generateToken, hashToken } from '../../shared/utils/crypto';
import type { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';

@injectable()
export class AuthService {
  constructor(
    @inject(AuthRepository) private repository: AuthRepository,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  async registerCustomer(data: RegisterInput): Promise<{ customer: CustomerPublic; tokens: AuthTokens }> {
    const existing = await this.repository.findCustomerByEmail(data.email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const password_hash = await hashPassword(data.password);
    const customer = await this.repository.createCustomer({
      email: data.email,
      password_hash,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone,
    });

    const tokens = await this.generateTokenPair(customer.id, customer.email, 'customer');

    this.eventBus.emit(EventTypes.CUSTOMER_REGISTERED, {
      customerId: customer.id,
      email: customer.email,
      firstName: customer.first_name,
      lastName: customer.last_name,
    });

    return {
      customer: this.toCustomerPublic(customer),
      tokens,
    };
  }

  async loginCustomer(email: string, password: string): Promise<{ customer: CustomerPublic; tokens: AuthTokens }> {
    const customer = await this.repository.findCustomerByEmail(email);
    if (!customer) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!customer.is_active) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const valid = await verifyPassword(customer.password_hash, password);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = await this.generateTokenPair(customer.id, customer.email, 'customer');

    return {
      customer: this.toCustomerPublic(customer),
      tokens,
    };
  }

  async loginAdmin(
    email: string,
    password: string,
  ): Promise<{ admin: { id: string; email: string; role: string }; tokens: AuthTokens }> {
    const admin = await this.repository.findAdminByEmail(email);
    if (!admin) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!admin.is_active) {
      throw new UnauthorizedError('Account is deactivated');
    }

    const valid = await verifyPassword(admin.password_hash, password);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const tokens = await this.generateTokenPair(admin.id, admin.email, 'admin', admin.role);

    await this.repository.updateAdminLastLogin(admin.id);

    return {
      admin: { id: admin.id, email: admin.email, role: admin.role },
      tokens,
    };
  }

  async refreshToken(token: string, userType: UserType): Promise<AuthTokens> {
    const tokenHash = hashToken(token);
    const storedToken = await this.repository.findRefreshToken(tokenHash);

    if (!storedToken) {
      throw new UnauthorizedError('Invalid or expired refresh token');
    }

    if (storedToken.user_type !== userType) {
      throw new UnauthorizedError('Invalid token type');
    }

    // Revoke old token (rotation)
    await this.repository.revokeRefreshToken(storedToken.id);

    // Get user info for new access token
    if (userType === 'customer') {
      const customer = await this.repository.findCustomerById(storedToken.user_id);
      if (!customer || !customer.is_active) {
        throw new UnauthorizedError('Account not found or deactivated');
      }
      return this.generateTokenPair(customer.id, customer.email, 'customer');
    } else {
      const admin = await this.repository.findAdminById(storedToken.user_id);
      if (!admin || !admin.is_active) {
        throw new UnauthorizedError('Account not found or deactivated');
      }
      return this.generateTokenPair(admin.id, admin.email, 'admin', admin.role);
    }
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    const storedToken = await this.repository.findRefreshToken(tokenHash);
    if (storedToken) {
      await this.repository.revokeRefreshToken(storedToken.id);
    }
  }

  async forgotPassword(email: string, userType: UserType): Promise<{ resetToken: string }> {
    if (userType === 'customer') {
      const customer = await this.repository.findCustomerByEmail(email);
      if (!customer) {
        // Return silently to prevent email enumeration
        return { resetToken: '' };
      }

      const token = generateToken();
      const tokenHash = hashToken(token);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await this.repository.createPasswordReset(customer.id, 'customer', tokenHash, expiresAt);

      return { resetToken: token };
    } else {
      const admin = await this.repository.findAdminByEmail(email);
      if (!admin) {
        return { resetToken: '' };
      }

      const token = generateToken();
      const tokenHash = hashToken(token);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

      await this.repository.createPasswordReset(admin.id, 'admin', tokenHash, expiresAt);

      return { resetToken: token };
    }
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const tokenHash = hashToken(token);
    const resetRecord = await this.repository.findPasswordReset(tokenHash);

    if (!resetRecord) {
      throw new BadRequestError('Invalid or expired reset token');
    }

    const passwordHash = await hashPassword(newPassword);

    if (resetRecord.user_type === 'customer') {
      await this.repository.updateCustomerPassword(resetRecord.user_id, passwordHash);
    } else {
      throw new BadRequestError('Admin password reset not supported through this endpoint');
    }

    await this.repository.markPasswordResetUsed(resetRecord.id);

    // Revoke all refresh tokens for security
    await this.repository.revokeAllUserTokens(resetRecord.user_id, resetRecord.user_type);
  }

  private async generateTokenPair(userId: string, email: string, type: UserType, role?: string): Promise<AuthTokens> {
    const payload: Record<string, unknown> = { sub: userId, email, type };
    if (role) {
      payload.role = role;
    }

    const accessToken = jwt.sign(payload, config.jwt.accessSecret, {
      algorithm: 'HS256',
      expiresIn: config.jwt.accessExpiry,
    } as jwt.SignOptions);

    const refreshTokenRaw = generateToken();
    const refreshTokenHash = hashToken(refreshTokenRaw);

    const expiryDays = type === 'admin' ? config.jwt.adminRefreshExpiryDays : config.jwt.refreshExpiryDays;
    const expiresAt = new Date(Date.now() + expiryDays * 24 * 60 * 60 * 1000);

    await this.repository.createRefreshToken(userId, type, refreshTokenHash, expiresAt);

    return {
      accessToken,
      refreshToken: refreshTokenRaw,
    };
  }

  private toCustomerPublic(customer: {
    id: string;
    email: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }): CustomerPublic {
    return {
      id: customer.id,
      email: customer.email,
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone,
    };
  }
}
