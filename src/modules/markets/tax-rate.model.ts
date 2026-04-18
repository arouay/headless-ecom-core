import type { UUID, Timestamps } from '../../shared/types/common';

export interface TaxRate extends Timestamps {
  id: UUID;
  market_id: UUID;
  name: string;
  rate: number;
  is_default: boolean;
  is_active: boolean;
}

export interface TaxRateWithMarket extends TaxRate {
  market_code: string;
  country_code: string;
}
