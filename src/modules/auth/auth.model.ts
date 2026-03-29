import type { UUID, Timestamps } from '../../shared/types/common';
import type { AdminRole, UserType } from '../../shared/types/common';

export interface Customer extends Timestamps {
  id: UUID;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  phone?: string;
  is_active: boolean;
}

export interface AdminUser extends Timestamps {
  id: UUID;
  email: string;
  password_hash: string;
  first_name: string;
  last_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at?: Date;
}

export interface RefreshToken {
  id: UUID;
  user_id: UUID;
  user_type: UserType;
  token_hash: string;
  expires_at: Date;
  revoked: boolean;
  created_at: Date;
}

export interface PasswordReset {
  id: UUID;
  user_id: UUID;
  user_type: UserType;
  token_hash: string;
  expires_at: Date;
  used: boolean;
  created_at: Date;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface CustomerPublic {
  id: UUID;
  email: string;
  first_name: string;
  last_name: string;
  phone?: string;
}
