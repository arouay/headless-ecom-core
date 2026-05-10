import { injectable, inject } from 'tsyringe';
import { AnnouncementRepository } from './announcement.repository';
import type { Announcement } from './announcement.model';
import type { CreateAnnouncementInput, UpdateAnnouncementInput } from './announcement.validation';
import { NotFoundError } from '../../shared/errors/AppError';
import type { UUID } from '../../shared/types/common';

@injectable()
export class AnnouncementService {
  constructor(@inject(AnnouncementRepository) private repo: AnnouncementRepository) {}

  async listAll(): Promise<Announcement[]> {
    return this.repo.findAll();
  }

  async getById(id: UUID): Promise<Announcement> {
    const announcement = await this.repo.findById(id);
    if (!announcement) throw new NotFoundError('Announcement', id);
    return announcement;
  }

  async listActiveFor(marketId: UUID | null, languageCode: string | null): Promise<Announcement[]> {
    return this.repo.findActiveFor(marketId, languageCode);
  }

  async create(data: CreateAnnouncementInput): Promise<Announcement> {
    return this.repo.create(data);
  }

  async update(id: UUID, data: UpdateAnnouncementInput): Promise<Announcement> {
    const updated = await this.repo.update(id, data);
    if (!updated) throw new NotFoundError('Announcement', id);
    return updated;
  }

  async delete(id: UUID): Promise<void> {
    const deleted = await this.repo.delete(id);
    if (!deleted) throw new NotFoundError('Announcement', id);
  }
}
