import { injectable, inject } from 'tsyringe';
import { PricingRepository } from './pricing.repository';
import type { Pricebook, PricebookEntry } from './pricing.model';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import type { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { logger } from '../../config/logger';

@injectable()
export class PricingService {
  constructor(@inject(PricingRepository) private repo: PricingRepository) {}

  // --- Pricebooks ---

  async listPricebooks(): Promise<Pricebook[]> {
    return this.repo.findAllPricebooks();
  }

  async getPricebook(id: UUID): Promise<Pricebook> {
    const pricebook = await this.repo.findPricebookById(id);
    if (!pricebook) {
      throw new NotFoundError('Pricebook', id);
    }
    return pricebook;
  }

  async createPricebook(data: {
    name: string;
    description?: string;
    priority?: number;
    is_active?: boolean;
    is_default?: boolean;
  }): Promise<Pricebook> {
    const pricebook = await this.repo.createPricebook(data);
    logger.info({ pricebookId: pricebook.id }, 'Pricebook created');
    return pricebook;
  }

  async updatePricebook(
    id: UUID,
    data: Partial<{
      name: string;
      description: string | null;
      priority: number;
      is_active: boolean;
      is_default: boolean;
    }>,
  ): Promise<Pricebook> {
    const pricebook = await this.repo.updatePricebook(id, data);
    if (!pricebook) {
      throw new NotFoundError('Pricebook', id);
    }
    logger.info({ pricebookId: id }, 'Pricebook updated');
    return pricebook;
  }

  async deletePricebook(id: UUID): Promise<void> {
    const pricebook = await this.repo.findPricebookById(id);
    if (!pricebook) {
      throw new NotFoundError('Pricebook', id);
    }

    if (pricebook.is_default) {
      throw new BadRequestError('Cannot delete the default pricebook');
    }

    await this.repo.deletePricebook(id);
    logger.info({ pricebookId: id }, 'Pricebook deleted');
  }

  // --- Entries ---

  async listEntries(pricebookId: UUID, pagination: PaginationParams): Promise<PaginatedResult<PricebookEntry>> {
    const pricebook = await this.repo.findPricebookById(pricebookId);
    if (!pricebook) {
      throw new NotFoundError('Pricebook', pricebookId);
    }
    return this.repo.findEntriesByPricebookId(pricebookId, pagination);
  }

  async createEntry(
    pricebookId: UUID,
    data: {
      variant_id: UUID;
      price: number;
      compare_at_price?: number | null;
      min_quantity?: number;
      start_date?: string | null;
      end_date?: string | null;
    },
  ): Promise<PricebookEntry> {
    const pricebook = await this.repo.findPricebookById(pricebookId);
    if (!pricebook) {
      throw new NotFoundError('Pricebook', pricebookId);
    }

    const entry = await this.repo.createEntry(pricebookId, data);
    logger.info({ entryId: entry.id, pricebookId }, 'Pricebook entry created');
    return entry;
  }

  async updateEntry(
    pricebookId: UUID,
    entryId: UUID,
    data: Partial<{
      price: number;
      compare_at_price: number | null;
      min_quantity: number;
      start_date: string | null;
      end_date: string | null;
    }>,
  ): Promise<PricebookEntry> {
    const entry = await this.repo.findEntryById(entryId);
    if (!entry || entry.pricebook_id !== pricebookId) {
      throw new NotFoundError('Pricebook entry', entryId);
    }

    const updated = await this.repo.updateEntry(entryId, data);
    if (!updated) {
      throw new NotFoundError('Pricebook entry', entryId);
    }

    logger.info({ entryId, pricebookId }, 'Pricebook entry updated');
    return updated;
  }

  async deleteEntry(pricebookId: UUID, entryId: UUID): Promise<void> {
    const entry = await this.repo.findEntryById(entryId);
    if (!entry || entry.pricebook_id !== pricebookId) {
      throw new NotFoundError('Pricebook entry', entryId);
    }

    await this.repo.deleteEntry(entryId);
    logger.info({ entryId, pricebookId }, 'Pricebook entry deleted');
  }

  // --- Price Resolution ---

  async resolvePrice(
    variantId: UUID,
    quantity?: number,
  ): Promise<{ price: number; compare_at_price: number | null; pricebook_id: UUID } | null> {
    const entry = await this.repo.resolvePrice(variantId, quantity || 1);
    if (!entry) return null;

    return {
      price: Number(entry.price),
      compare_at_price: entry.compare_at_price ? Number(entry.compare_at_price) : null,
      pricebook_id: entry.pricebook_id,
    };
  }
}
