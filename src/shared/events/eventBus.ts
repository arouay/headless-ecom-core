import { injectable } from 'tsyringe';
import { EventEmitter } from 'events';
import { logger } from '../../config/logger';
import type { EventType } from './eventTypes';

@injectable()
export class EventBus extends EventEmitter {
  constructor() {
    super();
    this.setMaxListeners(50);
  }

  emit(event: EventType | string, data?: unknown): boolean {
    logger.debug({ event }, 'Event emitted');
    return super.emit(event, data);
  }

  onEvent(event: EventType, handler: (data: any) => void | Promise<void>): void {
    this.on(event, async (data) => {
      try {
        await handler(data);
      } catch (err) {
        logger.error({ err, event }, 'Event handler error');
      }
    });
  }
}
