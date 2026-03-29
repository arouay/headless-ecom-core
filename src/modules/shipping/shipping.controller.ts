import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { ShippingService } from './shipping.service';
import { sendSuccess, sendPaginated, sendCreated, sendNoContent } from '../../shared/utils/response';
import { parsePagination } from '../../shared/utils/pagination';
import { ShipmentStatus } from './shipping.model';

@injectable()
export class ShippingController {
  constructor(@inject(ShippingService) private service: ShippingService) {}

  // --- Storefront ---

  async calculateRates(req: Request, res: Response): Promise<void> {
    const country = req.query.country as string;
    const weight = parseInt(req.query.weight as string, 10);
    const rates = await this.service.calculateRates(country, weight);
    sendSuccess(res, rates);
  }

  async getTracking(req: Request, res: Response): Promise<void> {
    const trackingNumber = req.params.trackingNumber as string;
    const tracking = await this.service.getTracking(trackingNumber);
    sendSuccess(res, tracking);
  }

  // --- Admin: Shipments ---

  async listShipments(req: Request, res: Response): Promise<void> {
    const pagination = parsePagination(req.query);
    const filters = {
      status: req.query.status as string | undefined,
      orderId: req.query.order_id as string | undefined,
      carrier: req.query.carrier as string | undefined,
    };
    const result = await this.service.listShipments(filters, pagination);
    sendPaginated(res, result);
  }

  async createShipment(req: Request, res: Response): Promise<void> {
    const shipment = await this.service.createShipment(req.body);
    sendCreated(res, shipment);
  }

  async updateShipment(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const shipment = await this.service.updateShipment(id, req.body);
    sendSuccess(res, shipment);
  }

  // --- Admin: Zones ---

  async listZones(_req: Request, res: Response): Promise<void> {
    const zones = await this.service.listZones();
    sendSuccess(res, zones);
  }

  async createZone(req: Request, res: Response): Promise<void> {
    const zone = await this.service.createZone(req.body);
    sendCreated(res, zone);
  }

  async updateZone(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const zone = await this.service.updateZone(id, req.body);
    sendSuccess(res, zone);
  }

  // --- Admin: Rates ---

  async listRates(req: Request, res: Response): Promise<void> {
    const zoneId = req.params.zoneId as string;
    const rates = await this.service.listRates(zoneId);
    sendSuccess(res, rates);
  }

  async createRate(req: Request, res: Response): Promise<void> {
    const zoneId = req.params.zoneId as string;
    const rate = await this.service.createRate(zoneId, req.body);
    sendCreated(res, rate);
  }

  async updateRate(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const rate = await this.service.updateRate(id, req.body);
    sendSuccess(res, rate);
  }

  async deleteRate(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    await this.service.deleteRate(id);
    sendNoContent(res);
  }
}
