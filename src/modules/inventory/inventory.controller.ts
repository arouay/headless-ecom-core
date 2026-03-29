import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { InventoryService } from './inventory.service';
import { sendSuccess, sendPaginated, sendCreated } from '../../shared/utils/response';
import { parsePagination } from '../../shared/utils/pagination';

@injectable()
export class InventoryController {
  constructor(@inject(InventoryService) private service: InventoryService) {}

  // --- Locations ---

  async listLocations(_req: Request, res: Response): Promise<void> {
    const locations = await this.service.listLocations();
    sendSuccess(res, locations);
  }

  async createLocation(req: Request, res: Response): Promise<void> {
    const location = await this.service.createLocation(req.body);
    sendCreated(res, location);
  }

  async updateLocation(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const location = await this.service.updateLocation(id, req.body);
    sendSuccess(res, location);
  }

  // --- Items ---

  async createItem(req: Request, res: Response): Promise<void> {
    const item = await this.service.createItem(req.body);
    sendCreated(res, item);
  }

  async listItems(req: Request, res: Response): Promise<void> {
    const pagination = parsePagination(req.query);
    const filters = {
      variantId: req.query.variant_id as string | undefined,
      locationId: req.query.location_id as string | undefined,
      lowStock: req.query.low_stock === 'true' ? true : undefined,
    };
    const result = await this.service.listItems(filters, pagination);
    sendPaginated(res, result);
  }

  async updateItem(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const item = await this.service.updateItem(id, req.body);
    sendSuccess(res, item);
  }

  async adjustStock(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { delta, reason } = req.body;
    const adjustedBy = req.admin?.id;
    const item = await this.service.adjustStock(id, delta, reason, adjustedBy);
    sendSuccess(res, item);
  }
}
