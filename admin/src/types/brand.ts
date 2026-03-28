export interface Brand {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateBrandInput {
  name: string;
  description?: string;
  logo_url?: string;
  is_active?: boolean;
}

export interface UpdateBrandInput extends Partial<CreateBrandInput> {}
