export interface MarketLanguage {
  id: string;
  market_id: string;
  language_code: string;
  is_default: boolean;
}

export interface Market {
  id: string;
  code: string;
  name: string;
  country_code: string;
  currency_code: string;
  is_default: boolean;
  is_active: boolean;
  languages: MarketLanguage[];
  created_at: string;
  updated_at: string;
}

export interface TaxRate {
  id: string;
  market_id: string;
  name: string;
  rate: number;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateMarketInput {
  code: string;
  name: string;
  country_code: string;
  currency_code: string;
  is_default?: boolean;
  is_active?: boolean;
  languages: { language_code: string; is_default: boolean }[];
}

export interface UpdateMarketInput {
  code?: string;
  name?: string;
  country_code?: string;
  currency_code?: string;
  is_default?: boolean;
  is_active?: boolean;
  languages?: { language_code: string; is_default: boolean }[];
}

export interface CreateTaxRateInput {
  name: string;
  rate: number;
  is_default?: boolean;
  is_active?: boolean;
}

export interface UpdateTaxRateInput {
  name?: string;
  rate?: number;
  is_default?: boolean;
  is_active?: boolean;
}
