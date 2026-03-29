import type { UUID, Timestamps } from '../../../shared/types/common';

export interface Brand extends Timestamps {
  id: UUID;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  is_active: boolean;
}
