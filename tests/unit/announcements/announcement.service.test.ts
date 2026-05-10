import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AnnouncementService } from '../../../src/modules/announcements/announcement.service';
import { AnnouncementRepository } from '../../../src/modules/announcements/announcement.repository';
import { NotFoundError } from '../../../src/shared/errors/AppError';

vi.mock('../../../src/config/logger', () => ({
  logger: { info: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

function createMockRepo(): AnnouncementRepository {
  return {
    findAll: vi.fn(),
    findById: vi.fn(),
    findActiveFor: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  } as unknown as AnnouncementRepository;
}

const sample = {
  id: 'ann-1',
  message: 'Free shipping over 50€',
  is_active: true,
  market_id: 'market-fr',
  language_code: 'fr',
  display_order: 0,
  cycle_interval_ms: 5000,
  created_at: new Date(),
  updated_at: new Date(),
};

describe('AnnouncementService', () => {
  let service: AnnouncementService;
  let repo: ReturnType<typeof createMockRepo>;

  beforeEach(() => {
    vi.clearAllMocks();
    repo = createMockRepo();
    service = new AnnouncementService(repo as any);
  });

  describe('listAll', () => {
    it('returns all announcements', async () => {
      (repo.findAll as ReturnType<typeof vi.fn>).mockResolvedValue([sample]);
      const result = await service.listAll();
      expect(result).toEqual([sample]);
      expect(repo.findAll).toHaveBeenCalled();
    });
  });

  describe('getById', () => {
    it('returns the announcement when found', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(sample);
      const result = await service.getById('ann-1');
      expect(result).toEqual(sample);
    });

    it('throws NotFoundError when missing', async () => {
      (repo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      await expect(service.getById('missing')).rejects.toThrow(NotFoundError);
    });
  });

  describe('listActiveFor', () => {
    it('passes market and language to the repo', async () => {
      (repo.findActiveFor as ReturnType<typeof vi.fn>).mockResolvedValue([sample]);
      const result = await service.listActiveFor('market-fr', 'fr');
      expect(result).toEqual([sample]);
      expect(repo.findActiveFor).toHaveBeenCalledWith('market-fr', 'fr');
    });

    it('passes nulls when no market/language given', async () => {
      (repo.findActiveFor as ReturnType<typeof vi.fn>).mockResolvedValue([]);
      await service.listActiveFor(null, null);
      expect(repo.findActiveFor).toHaveBeenCalledWith(null, null);
    });
  });

  describe('create', () => {
    it('delegates to repo and returns the created announcement', async () => {
      (repo.create as ReturnType<typeof vi.fn>).mockResolvedValue(sample);
      const input = {
        message: 'Hello',
        market_id: 'market-fr',
        language_code: 'fr',
        cycle_interval_ms: 4000,
      };
      const result = await service.create(input);
      expect(result).toEqual(sample);
      expect(repo.create).toHaveBeenCalledWith(input);
    });
  });

  describe('update', () => {
    it('returns the updated announcement', async () => {
      const updated = { ...sample, message: 'Updated' };
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(updated);
      const result = await service.update('ann-1', { message: 'Updated' });
      expect(result).toEqual(updated);
      expect(repo.update).toHaveBeenCalledWith('ann-1', { message: 'Updated' });
    });

    it('throws NotFoundError when the row is missing', async () => {
      (repo.update as ReturnType<typeof vi.fn>).mockResolvedValue(null);
      await expect(service.update('missing', { message: 'x' })).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('completes when the row exists', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(true);
      await expect(service.delete('ann-1')).resolves.toBeUndefined();
    });

    it('throws NotFoundError when the row is missing', async () => {
      (repo.delete as ReturnType<typeof vi.fn>).mockResolvedValue(false);
      await expect(service.delete('missing')).rejects.toThrow(NotFoundError);
    });
  });
});
