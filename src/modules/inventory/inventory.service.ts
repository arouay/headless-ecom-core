import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import { InventoryRepository } from './inventory.repository';
import { InventoryLocation, InventoryItem } from './inventory.model';
import { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { logger } from '../../config/logger';

@injectable()
export class InventoryService {
  constructor(
    @inject(InventoryRepository) private repo: InventoryRepository,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus
  ) {}

  // --- Locations ---

  async listLocations(): Promise<InventoryLocation[]> {
    return this.repo.findAllLocations();
  }

  async getLocation(id: UUID): Promise<InventoryLocation> {
    const location = await this.repo.findLocationById(id);
    if (!location) {
      throw new NotFoundError('Inventory location', id);
    }
    return location;
  }

  async createLocation(data: {
    name: string;
    address?: string;
    city?: string;
    country?: string;
    is_active?: boolean;
  }): Promise<InventoryLocation> {
    const location = await this.repo.createLocation(data);
    logger.info({ locationId: location.id }, 'Inventory location created');
    return location;
  }

  async updateLocation(
    id: UUID,
    data: Partial<{
      name: string;
      address: string | null;
      city: string | null;
      country: string | null;
      is_active: boolean;
    }>
  ): Promise<InventoryLocation> {
    const location = await this.repo.updateLocation(id, data);
    if (!location) {
      throw new NotFoundError('Inventory location', id);
    }
    logger.info({ locationId: id }, 'Inventory location updated');
    return location;
  }

  // --- Items ---

  async createItem(data: {
    variant_id: UUID;
    location_id: UUID;
    quantity: number;
    reserved?: number;
    low_stock_threshold?: number;
  }): Promise<InventoryItem> {
    const item = await this.repo.createItem(data);
    logger.info({ itemId: item.id, variantId: item.variant_id, locationId: item.location_id }, 'Inventory item created');
    return item;
  }

  async listItems(
    filters: {
      variantId?: UUID;
      locationId?: UUID;
      lowStock?: boolean;
    },
    pagination: PaginationParams
  ): Promise<PaginatedResult<InventoryItem>> {
    return this.repo.findAllItems(filters, pagination);
  }

  async getItem(id: UUID): Promise<InventoryItem> {
    const item = await this.repo.findItemById(id);
    if (!item) {
      throw new NotFoundError('Inventory item', id);
    }
    return item;
  }

  async updateItem(
    id: UUID,
    data: Partial<{
      quantity: number;
      reserved: number;
      low_stock_threshold: number;
    }>
  ): Promise<InventoryItem> {
    const item = await this.repo.updateItem(id, data);
    if (!item) {
      throw new NotFoundError('Inventory item', id);
    }
    logger.info({ itemId: id }, 'Inventory item updated');
    return item;
  }

  async adjustStock(
    itemId: UUID,
    delta: number,
    reason?: string,
    adjustedBy?: UUID
  ): Promise<InventoryItem> {
    const existingItem = await this.repo.findItemById(itemId);
    if (!existingItem) {
      throw new NotFoundError('Inventory item', itemId);
    }

    const newQuantity = existingItem.quantity + delta;
    if (newQuantity < 0) {
      throw new BadRequestError(
        `Cannot reduce stock below 0. Current quantity: ${existingItem.quantity}, adjustment: ${delta}`
      );
    }

    const item = await this.repo.adjustQuantity(itemId, delta);
    if (!item) {
      throw new NotFoundError('Inventory item', itemId);
    }

    // Record the adjustment
    await this.repo.createAdjustment({
      inventory_item_id: itemId,
      delta,
      reason,
      adjusted_by: adjustedBy,
    });

    this.eventBus.emit(EventTypes.INVENTORY_ADJUSTED, {
      itemId: item.id,
      variantId: item.variant_id,
      locationId: item.location_id,
      delta,
      newQuantity: item.quantity,
      reason,
    });

    // Check for low stock
    if (item.quantity <= 0) {
      this.eventBus.emit(EventTypes.INVENTORY_OUT_OF_STOCK, {
        itemId: item.id,
        variantId: item.variant_id,
        locationId: item.location_id,
      });
      logger.warn({ itemId: item.id, variantId: item.variant_id }, 'Inventory item out of stock');
    } else if (item.quantity <= item.low_stock_threshold) {
      this.eventBus.emit(EventTypes.INVENTORY_LOW_STOCK, {
        itemId: item.id,
        variantId: item.variant_id,
        locationId: item.location_id,
        quantity: item.quantity,
        threshold: item.low_stock_threshold,
      });
      logger.warn(
        { itemId: item.id, variantId: item.variant_id, quantity: item.quantity },
        'Inventory item low stock'
      );
    }

    logger.info({ itemId, delta, newQuantity: item.quantity }, 'Stock adjusted');
    return item;
  }

  async getStockForVariant(variantId: UUID): Promise<number> {
    return this.repo.getTotalStock(variantId);
  }

  async getLowStockItems(): Promise<InventoryItem[]> {
    return this.repo.findLowStockItems();
  }
}
