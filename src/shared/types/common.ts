export type UUID = string;

export interface Timestamps {
  created_at: Date;
  updated_at: Date;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SortParams {
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export type AdminRole = 'super_admin' | 'admin' | 'editor' | 'viewer';
export type UserType = 'customer' | 'admin';
