import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { OrderService } from './order.service';
import { OrderStatus } from './order.model';
import { sendSuccess, sendPaginated } from '../../shared/utils/response';
import { parsePagination } from '../../shared/utils/pagination';
import { UnauthorizedError } from '../../shared/errors/AppError';

@injectable()
export class OrderController {
  constructor(@inject(OrderService) private service: OrderService) {}

  // --- Storefront ---

  async listMyOrders(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      throw new UnauthorizedError();
    }
    const pagination = parsePagination(req.query);
    const result = await this.service.listByCustomer(req.customer.id, pagination);
    sendPaginated(res, result);
  }

  async getMyOrder(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      throw new UnauthorizedError();
    }
    const id = req.params.id as string;
    const order = await this.service.getById(id, req.customer.id);
    sendSuccess(res, order);
  }

  async cancelMyOrder(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      throw new UnauthorizedError();
    }
    const id = req.params.id as string;
    const order = await this.service.cancelOrder(id, req.customer.id);
    sendSuccess(res, order);
  }

  // --- Admin ---

  async listAllOrders(req: Request, res: Response): Promise<void> {
    const pagination = parsePagination(req.query);
    const filters = {
      status: req.query.status as string | undefined,
      customerId: req.query.customer_id as string | undefined,
      dateFrom: req.query.date_from as string | undefined,
      dateTo: req.query.date_to as string | undefined,
    };
    const result = await this.service.listAll(filters, pagination);
    sendPaginated(res, result);
  }

  async getOrder(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const order = await this.service.getById(id);
    sendSuccess(res, order);
  }

  async updateOrderStatus(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { status, note } = req.body;
    const changedBy = req.admin?.id;
    const order = await this.service.updateStatus(
      id,
      status as OrderStatus,
      changedBy,
      note
    );
    sendSuccess(res, order);
  }

  async refundOrder(req: Request, res: Response): Promise<void> {
    const id = req.params.id as string;
    const { amount, reason } = req.body;
    const order = await this.service.refund(id, amount, reason);
    sendSuccess(res, order);
  }
}
