import { injectable, inject } from 'tsyringe';
import { AdminRepository } from './admin.repository';
import type { AdminUser, AdminUserPublic, DashboardStats } from './admin.model';
import type { CreateAdminInput, UpdateAdminInput } from './admin.validation';
import type { PaginationParams, AdminRole } from '../../shared/types/common';
import {
  NotFoundError,
  ConflictError,
  ForbiddenError,
} from '../../shared/errors/AppError';

@injectable()
export class AdminService {
  constructor(@inject(AdminRepository) private repository: AdminRepository) {}

  async getAll(params: PaginationParams & { role?: AdminRole; is_active?: boolean }): Promise<{
    data: AdminUserPublic[];
    total: number;
  }> {
    const { data, total } = await this.repository.findAll(params);
    return {
      data: data.map(this.toPublic),
      total,
    };
  }

  async getById(id: string): Promise<AdminUserPublic> {
    const admin = await this.repository.findById(id);
    if (!admin) {
      throw new NotFoundError('Admin user', id);
    }
    return this.toPublic(admin);
  }

  async create(data: CreateAdminInput): Promise<AdminUserPublic> {
    const existing = await this.repository.findByEmail(data.email);
    if (existing) {
      throw new ConflictError('Email already registered');
    }

    const admin = await this.repository.create(data);
    return this.toPublic(admin);
  }

  async update(id: string, data: UpdateAdminInput, requesterId: string): Promise<AdminUserPublic> {
    // Prevent self-role change or self-deactivation
    if (id === requesterId) {
      if (data.role !== undefined) {
        throw new ForbiddenError('Cannot change your own role');
      }
      if (data.is_active === false) {
        throw new ForbiddenError('Cannot deactivate your own account');
      }
    }

    if (data.email !== undefined) {
      const existing = await this.repository.findByEmail(data.email);
      if (existing && existing.id !== id) {
        throw new ConflictError('Email already registered');
      }
    }

    const admin = await this.repository.update(id, data);
    if (!admin) {
      throw new NotFoundError('Admin user', id);
    }
    return this.toPublic(admin);
  }

  async delete(id: string, requesterId: string): Promise<void> {
    if (id === requesterId) {
      throw new ForbiddenError('Cannot delete your own account');
    }

    const deleted = await this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Admin user', id);
    }
  }

  async getDashboardStats(): Promise<DashboardStats> {
    return this.repository.getDashboardStats();
  }

  private toPublic(admin: AdminUser): AdminUserPublic {
    return {
      id: admin.id,
      email: admin.email,
      first_name: admin.first_name,
      last_name: admin.last_name,
      role: admin.role,
      is_active: admin.is_active,
      last_login_at: admin.last_login_at,
      created_at: admin.created_at,
      updated_at: admin.updated_at,
    };
  }
}
