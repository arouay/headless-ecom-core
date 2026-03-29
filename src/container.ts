import 'reflect-metadata';
import { container } from 'tsyringe';
import type { Pool } from 'pg';
import type Redis from 'ioredis';
import { pool } from './config/database';
import { redis } from './config/redis';
import { CacheManager } from './shared/cache/cacheManager';
import { EventBus } from './shared/events/eventBus';

// --- Infrastructure tokens ---
export const DI_TOKENS = {
  Pool: Symbol('Pool'),
  Redis: Symbol('Redis'),
  CacheManager: Symbol('CacheManager'),
  EventBus: Symbol('EventBus'),
} as const;

// --- Register infrastructure singletons ---
container.register<Pool>(DI_TOKENS.Pool, { useValue: pool });
container.register<Redis>(DI_TOKENS.Redis, { useValue: redis });
container.registerSingleton<CacheManager>(DI_TOKENS.CacheManager, CacheManager);
container.registerSingleton<EventBus>(DI_TOKENS.EventBus, EventBus);

export { container };
