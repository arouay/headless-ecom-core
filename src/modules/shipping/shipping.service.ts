import { injectable, inject } from 'tsyringe';
import { DI_TOKENS } from '../../container';
import { ShippingRepository } from './shipping.repository';
import { BaridAlMaghribCarrier } from './carriers/baridAlMaghrib.carrier';
import type { ShippingZone, ShippingRate, Shipment, TrackingInfo, ShipmentStatus } from './shipping.model';
import type { CacheManager } from '../../shared/cache/cacheManager';
import { CacheKeys } from '../../shared/cache/keys';
import type { EventBus } from '../../shared/events/eventBus';
import { EventTypes } from '../../shared/events/eventTypes';
import { NotFoundError, BadRequestError } from '../../shared/errors/AppError';
import type { UUID, PaginationParams, PaginatedResult } from '../../shared/types/common';
import { logger } from '../../config/logger';

const TRACKING_CACHE_TTL = 1800; // 30 minutes
const ZONES_CACHE_TTL = 3600; // 1 hour

@injectable()
export class ShippingService {
  constructor(
    @inject(ShippingRepository) private repo: ShippingRepository,
    @inject(BaridAlMaghribCarrier) private baridCarrier: BaridAlMaghribCarrier,
    @inject(DI_TOKENS.CacheManager) private cache: CacheManager,
    @inject(DI_TOKENS.EventBus) private eventBus: EventBus,
  ) {}

  // --- Storefront ---

  async calculateRates(countryCode: string, weightGrams: number): Promise<ShippingRate[]> {
    const zone = await this.repo.findZoneByCountry(countryCode);
    if (!zone) {
      return [];
    }

    const cacheKey = `shipping:calc:${countryCode}:${weightGrams}`;
    const cached = await this.cache.get<ShippingRate[]>(cacheKey);
    if (cached) return cached;

    const rates = await this.repo.findRateForWeight(zone.id, weightGrams);

    await this.cache.set(cacheKey, rates, ZONES_CACHE_TTL);
    return rates;
  }

  async getTracking(trackingNumber: string): Promise<TrackingInfo> {
    const cacheKey = `shipping:tracking:${trackingNumber}`;
    const cached = await this.cache.get<TrackingInfo>(cacheKey);
    if (cached) return cached;

    // Try the Barid Al Maghrib carrier first (local DB lookup)
    const trackingInfo = await this.baridCarrier.getTrackingInfo(trackingNumber);
    if (!trackingInfo) {
      throw new NotFoundError('Tracking info', trackingNumber);
    }

    await this.cache.set(cacheKey, trackingInfo, TRACKING_CACHE_TTL);
    return trackingInfo;
  }

  // --- Zones ---

  async listZones(): Promise<ShippingZone[]> {
    return this.repo.findAllZones();
  }

  async getZone(id: UUID): Promise<ShippingZone> {
    const zone = await this.repo.findZoneById(id);
    if (!zone) {
      throw new NotFoundError('Shipping zone', id);
    }
    return zone;
  }

  async createZone(data: { name: string; countries: string[]; is_active?: boolean }): Promise<ShippingZone> {
    const zone = await this.repo.createZone(data);
    await this.cache.invalidatePattern('shipping:*');
    logger.info({ zoneId: zone.id }, 'Shipping zone created');
    return zone;
  }

  async updateZone(
    id: UUID,
    data: Partial<{ name: string; countries: string[]; is_active: boolean }>,
  ): Promise<ShippingZone> {
    const zone = await this.repo.updateZone(id, data);
    if (!zone) {
      throw new NotFoundError('Shipping zone', id);
    }
    await this.cache.invalidatePattern('shipping:*');
    logger.info({ zoneId: id }, 'Shipping zone updated');
    return zone;
  }

  // --- Rates ---

  async listRates(zoneId: UUID): Promise<ShippingRate[]> {
    const zone = await this.repo.findZoneById(zoneId);
    if (!zone) {
      throw new NotFoundError('Shipping zone', zoneId);
    }
    return this.repo.findRatesByZoneId(zoneId);
  }

  async createRate(
    zoneId: UUID,
    data: {
      name: string;
      min_weight_grams: number;
      max_weight_grams: number;
      price: number;
      estimated_days_min: number;
      estimated_days_max: number;
      is_active?: boolean;
    },
  ): Promise<ShippingRate> {
    const zone = await this.repo.findZoneById(zoneId);
    if (!zone) {
      throw new NotFoundError('Shipping zone', zoneId);
    }

    if (data.min_weight_grams >= data.max_weight_grams) {
      throw new BadRequestError('min_weight_grams must be less than max_weight_grams');
    }

    const rate = await this.repo.createRate(zoneId, data);
    await this.cache.invalidatePattern('shipping:*');
    logger.info({ rateId: rate.id, zoneId }, 'Shipping rate created');
    return rate;
  }

  async updateRate(
    id: UUID,
    data: Partial<{
      name: string;
      min_weight_grams: number;
      max_weight_grams: number;
      price: number;
      estimated_days_min: number;
      estimated_days_max: number;
      is_active: boolean;
    }>,
  ): Promise<ShippingRate> {
    const rate = await this.repo.updateRate(id, data);
    if (!rate) {
      throw new NotFoundError('Shipping rate', id);
    }
    await this.cache.invalidatePattern('shipping:*');
    logger.info({ rateId: id }, 'Shipping rate updated');
    return rate;
  }

  async deleteRate(id: UUID): Promise<void> {
    const deleted = await this.repo.deleteRate(id);
    if (!deleted) {
      throw new NotFoundError('Shipping rate', id);
    }
    await this.cache.invalidatePattern('shipping:*');
    logger.info({ rateId: id }, 'Shipping rate deleted');
  }

  // --- Shipments ---

  async listShipments(
    filters: { status?: string; orderId?: UUID; carrier?: string },
    pagination: PaginationParams,
  ): Promise<PaginatedResult<Shipment>> {
    return this.repo.findAllShipments(filters, pagination);
  }

  async createShipment(data: {
    order_id: UUID;
    carrier: string;
    tracking_number?: string;
    shipping_rate_id?: UUID;
    estimated_delivery?: string;
  }): Promise<Shipment> {
    const shipment = await this.repo.createShipment(data);

    this.eventBus.emit(EventTypes.SHIPMENT_CREATED, {
      shipmentId: shipment.id,
      orderId: shipment.order_id,
      carrier: shipment.carrier,
      trackingNumber: shipment.tracking_number,
    });

    logger.info({ shipmentId: shipment.id, orderId: data.order_id }, 'Shipment created');
    return shipment;
  }

  async updateShipment(
    id: UUID,
    data: Partial<{
      carrier: string;
      tracking_number: string;
      status: ShipmentStatus;
      label_url: string;
      estimated_delivery: string;
    }>,
  ): Promise<Shipment> {
    const shipment = await this.repo.updateShipment(id, data);
    if (!shipment) {
      throw new NotFoundError('Shipment', id);
    }

    // Invalidate tracking cache if tracking number exists
    if (shipment.tracking_number) {
      await this.cache.del(`shipping:tracking:${shipment.tracking_number}`);
    }

    this.eventBus.emit(EventTypes.SHIPMENT_UPDATED, {
      shipmentId: shipment.id,
      orderId: shipment.order_id,
      status: shipment.status,
      trackingNumber: shipment.tracking_number,
    });

    logger.info({ shipmentId: id, status: data.status }, 'Shipment updated');
    return shipment;
  }
}
