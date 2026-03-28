import { injectable, inject } from 'tsyringe';
import { AddressRepository } from './address.repository';
import { UUID } from '../../shared/types/common';
import { Address } from './address.model';
import { CreateAddressInput, UpdateAddressInput } from './address.validation';
import { NotFoundError, ForbiddenError } from '../../shared/errors/AppError';

@injectable()
export class AddressService {
  constructor(@inject(AddressRepository) private repo: AddressRepository) {}

  async list(customerId: UUID): Promise<Address[]> {
    return this.repo.findByCustomerId(customerId);
  }

  async getById(addressId: UUID, customerId: UUID): Promise<Address> {
    const address = await this.repo.findById(addressId);
    if (!address) {
      throw new NotFoundError('Address', addressId);
    }
    if (address.customer_id !== customerId) {
      throw new ForbiddenError('You do not have access to this address');
    }
    return address;
  }

  async create(customerId: UUID, data: CreateAddressInput): Promise<Address> {
    return this.repo.create(customerId, data);
  }

  async update(
    addressId: UUID,
    customerId: UUID,
    data: UpdateAddressInput
  ): Promise<Address> {
    const address = await this.repo.findById(addressId);
    if (!address) {
      throw new NotFoundError('Address', addressId);
    }
    if (address.customer_id !== customerId) {
      throw new ForbiddenError('You do not have access to this address');
    }

    const updated = await this.repo.update(addressId, customerId, data);
    return updated!;
  }

  async delete(addressId: UUID, customerId: UUID): Promise<void> {
    const address = await this.repo.findById(addressId);
    if (!address) {
      throw new NotFoundError('Address', addressId);
    }
    if (address.customer_id !== customerId) {
      throw new ForbiddenError('You do not have access to this address');
    }

    await this.repo.delete(addressId);
  }
}
