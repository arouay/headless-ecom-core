import { injectable, inject } from 'tsyringe';
import type { Pool } from 'pg';
import { DI_TOKENS } from '../../../container';
import type { IShippingCarrier } from './carrier.interface';
import type { TrackingInfo, Shipment, ShipmentStatus } from '../shipping.model';

@injectable()
export class BaridAlMaghribCarrier implements IShippingCarrier {
  readonly name = 'barid_al_maghrib';

  constructor(@inject(DI_TOKENS.Pool) private pool: Pool) {}

  async getTrackingInfo(trackingNumber: string): Promise<TrackingInfo | null> {
    const { rows } = await this.pool.query<Shipment>(`SELECT * FROM shipments WHERE tracking_number = $1`, [
      trackingNumber,
    ]);

    if (rows.length === 0) return null;

    const shipment = rows[0];

    const events = [];

    if (shipment.created_at) {
      events.push({
        timestamp: shipment.created_at,
        status: 'pending',
        location: null,
        description: 'Shipment created',
      });
    }

    if (shipment.shipped_at) {
      events.push({
        timestamp: shipment.shipped_at,
        status: 'in_transit',
        location: null,
        description: 'Package shipped',
      });
    }

    if (shipment.delivered_at) {
      events.push({
        timestamp: shipment.delivered_at,
        status: 'delivered',
        location: null,
        description: 'Package delivered',
      });
    }

    return {
      trackingNumber: shipment.tracking_number!,
      carrier: shipment.carrier,
      status: shipment.status as ShipmentStatus,
      estimatedDelivery: shipment.estimated_delivery,
      events,
    };
  }
}
