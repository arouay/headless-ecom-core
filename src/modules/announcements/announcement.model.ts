import type { UUID, Timestamps } from '../../shared/types/common';

export interface Announcement extends Timestamps {
  id: UUID;
  message: string;
  is_active: boolean;
  market_id: UUID | null;
  language_code: string | null;
  display_order: number;
  cycle_interval_ms: number;
}
