import { vi } from 'vitest';
import { Pool, PoolClient, QueryResult } from 'pg';
import { EventBus } from '../../src/shared/events/eventBus';
import { CacheManager } from '../../src/shared/cache/cacheManager';

export function createMockPool(queryResult: Partial<QueryResult> = { rows: [], rowCount: 0 }): Pool {
  const mockClient: Partial<PoolClient> = {
    query: vi.fn().mockResolvedValue(queryResult),
    release: vi.fn(),
  };
  return {
    query: vi.fn().mockResolvedValue(queryResult),
    connect: vi.fn().mockResolvedValue(mockClient),
  } as unknown as Pool;
}

export function createMockPoolWithClient(): { pool: Pool; client: PoolClient } {
  const client: Partial<PoolClient> = {
    query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    release: vi.fn(),
  };
  const pool = {
    query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    connect: vi.fn().mockResolvedValue(client),
  } as unknown as Pool;
  return { pool, client: client as PoolClient };
}

export function createMockEventBus(): EventBus {
  return {
    emit: vi.fn().mockReturnValue(true),
    onEvent: vi.fn(),
    on: vi.fn(),
    setMaxListeners: vi.fn(),
  } as unknown as EventBus;
}

export function createMockCacheManager(): CacheManager {
  return {
    get: vi.fn().mockResolvedValue(null),
    set: vi.fn().mockResolvedValue(undefined),
    del: vi.fn().mockResolvedValue(undefined),
    invalidatePattern: vi.fn().mockResolvedValue(undefined),
    getOrSet: vi.fn().mockImplementation((_key: string, _ttl: number, factory: () => Promise<any>) => factory()),
    incrementVersion: vi.fn().mockResolvedValue(1),
    getVersion: vi.fn().mockResolvedValue(0),
  } as unknown as CacheManager;
}

export function mockQuerySequence(pool: Pool, ...results: Partial<QueryResult>[]): void {
  const mockQuery = pool.query as ReturnType<typeof vi.fn>;
  for (const result of results) {
    mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 0, ...result });
  }
}

export function mockClientQuerySequence(client: PoolClient, ...results: Partial<QueryResult>[]): void {
  const mockQuery = client.query as ReturnType<typeof vi.fn>;
  for (const result of results) {
    mockQuery.mockResolvedValueOnce({ rows: [], rowCount: 0, ...result });
  }
}
