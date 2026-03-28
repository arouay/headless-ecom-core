import { injectable, inject } from 'tsyringe';
import { verifyPassword, hashPassword } from '../../shared/utils/crypto';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import { PaginationParams } from '../../shared/types/common';
import { CustomerRepository } from './customer.repository';
import { CustomerProfile } from './customer.model';
import {
  UpdateProfileInput,
  ChangePasswordInput,
  AdminUpdateCustomerInput,
} from './customer.validation';

@injectable()
export class CustomerService {
  constructor(
    @inject(CustomerRepository) private repo: CustomerRepository
  ) {}

  // ========================
  // Customer storefront
  // ========================

  async getProfile(customerId: string): Promise<CustomerProfile> {
    const customer = await this.repo.findById(customerId);
    if (!customer) throw new NotFoundError('Customer', customerId);

    const [orderCount, totalSpent] = await Promise.all([
      this.repo.getOrderCount(customerId),
      this.repo.getTotalSpent(customerId),
    ]);

    return {
      id: customer.id,
      email: customer.email,
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone,
      is_active: customer.is_active,
      created_at: customer.created_at,
      updated_at: customer.updated_at,
      order_count: orderCount,
      total_spent: totalSpent,
    };
  }

  async updateProfile(customerId: string, data: UpdateProfileInput) {
    const customer = await this.repo.findById(customerId);
    if (!customer) throw new NotFoundError('Customer', customerId);

    return this.repo.update(customerId, data);
  }

  async changePassword(customerId: string, input: ChangePasswordInput) {
    const customer = await this.repo.findByIdWithPassword(customerId);
    if (!customer) throw new NotFoundError('Customer', customerId);

    const isValid = await verifyPassword(customer.password_hash, input.current_password);
    if (!isValid) {
      throw new BadRequestError('Current password is incorrect');
    }

    const newHash = await hashPassword(input.new_password);
    await this.repo.updatePassword(customerId, newHash);
  }

  // ========================
  // Admin
  // ========================

  async listAll(filters: { q?: string; isActive?: boolean }, pagination: PaginationParams) {
    return this.repo.findAll(filters, pagination);
  }

  async adminGetById(id: string): Promise<CustomerProfile> {
    const customer = await this.repo.findById(id);
    if (!customer) throw new NotFoundError('Customer', id);

    const [orderCount, totalSpent] = await Promise.all([
      this.repo.getOrderCount(id),
      this.repo.getTotalSpent(id),
    ]);

    return {
      id: customer.id,
      email: customer.email,
      first_name: customer.first_name,
      last_name: customer.last_name,
      phone: customer.phone,
      is_active: customer.is_active,
      created_at: customer.created_at,
      updated_at: customer.updated_at,
      order_count: orderCount,
      total_spent: totalSpent,
    };
  }

  async adminUpdate(id: string, data: AdminUpdateCustomerInput) {
    const customer = await this.repo.findById(id);
    if (!customer) throw new NotFoundError('Customer', id);

    return this.repo.update(id, data);
  }
}
