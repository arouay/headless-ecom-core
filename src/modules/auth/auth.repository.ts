import { injectable, inject } from 'tsyringe';
import { Pool } from 'pg';
import { DI_TOKENS } from '../../container';
import { UUID, UserType } from '../../shared/types/common';
import { Customer, AdminUser, RefreshToken, PasswordReset } from './auth.model';

@injectable()
export class AuthRepository {
  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async findCustomerByEmail(email: string): Promise<Customer | null> {
    const { rows } = await this.pool.query<Customer>(
      'SELECT * FROM customers WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  }

  async findCustomerById(id: UUID): Promise<Customer | null> {
    const { rows } = await this.pool.query<Customer>(
      'SELECT * FROM customers WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async createCustomer(data: {
    email: string;
    password_hash: string;
    first_name: string;
    last_name: string;
    phone?: string;
  }): Promise<Customer> {
    const { rows } = await this.pool.query<Customer>(
      `INSERT INTO customers (email, password_hash, first_name, last_name, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [data.email, data.password_hash, data.first_name, data.last_name, data.phone || null]
    );
    return rows[0];
  }

  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    const { rows } = await this.pool.query<AdminUser>(
      'SELECT * FROM admin_users WHERE email = $1',
      [email]
    );
    return rows[0] || null;
  }

  async findAdminById(id: UUID): Promise<AdminUser | null> {
    const { rows } = await this.pool.query<AdminUser>(
      'SELECT * FROM admin_users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  }

  async createRefreshToken(
    userId: UUID,
    userType: UserType,
    tokenHash: string,
    expiresAt: Date
  ): Promise<RefreshToken> {
    const { rows } = await this.pool.query<RefreshToken>(
      `INSERT INTO refresh_tokens (user_id, user_type, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, userType, tokenHash, expiresAt]
    );
    return rows[0];
  }

  async findRefreshToken(tokenHash: string): Promise<RefreshToken | null> {
    const { rows } = await this.pool.query<RefreshToken>(
      `SELECT * FROM refresh_tokens
       WHERE token_hash = $1 AND revoked = false AND expires_at > NOW()`,
      [tokenHash]
    );
    return rows[0] || null;
  }

  async revokeRefreshToken(id: UUID): Promise<void> {
    await this.pool.query(
      'UPDATE refresh_tokens SET revoked = true WHERE id = $1',
      [id]
    );
  }

  async revokeAllUserTokens(userId: UUID, userType: UserType): Promise<void> {
    await this.pool.query(
      'UPDATE refresh_tokens SET revoked = true WHERE user_id = $1 AND user_type = $2 AND revoked = false',
      [userId, userType]
    );
  }

  async createPasswordReset(
    userId: UUID,
    userType: UserType,
    tokenHash: string,
    expiresAt: Date
  ): Promise<PasswordReset> {
    const { rows } = await this.pool.query<PasswordReset>(
      `INSERT INTO password_resets (user_id, user_type, token_hash, expires_at)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, userType, tokenHash, expiresAt]
    );
    return rows[0];
  }

  async findPasswordReset(tokenHash: string): Promise<PasswordReset | null> {
    const { rows } = await this.pool.query<PasswordReset>(
      `SELECT * FROM password_resets
       WHERE token_hash = $1 AND used = false AND expires_at > NOW()`,
      [tokenHash]
    );
    return rows[0] || null;
  }

  async markPasswordResetUsed(id: UUID): Promise<void> {
    await this.pool.query(
      'UPDATE password_resets SET used = true WHERE id = $1',
      [id]
    );
  }

  async updateCustomerPassword(id: UUID, passwordHash: string): Promise<void> {
    await this.pool.query(
      'UPDATE customers SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [passwordHash, id]
    );
  }

  async updateAdminLastLogin(id: UUID): Promise<void> {
    await this.pool.query(
      'UPDATE admin_users SET last_login_at = NOW() WHERE id = $1',
      [id]
    );
  }
}
