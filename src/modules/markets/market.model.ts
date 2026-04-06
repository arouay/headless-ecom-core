import type { UUID, Timestamps } from '../../shared/types/common';

export interface Market extends Timestamps {
  id: UUID;
  code: string;
  name: string;
  country_code: string;
  currency_code: string;
  is_default: boolean;
  is_active: boolean;
}

export interface MarketLanguage {
  id: UUID;
  market_id: UUID;
  language_code: string;
  is_default: boolean;
}

export interface MarketWithLanguages extends Market {
  languages: MarketLanguage[];
}

export interface ResolvedMarket {
  id: UUID;
  code: string;
  country_code: string;
  currency_code: string;
}
