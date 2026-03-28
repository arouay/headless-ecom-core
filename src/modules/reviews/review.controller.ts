import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { ReviewService } from './review.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class ReviewController {
  constructor(@inject(ReviewService) private service: ReviewService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const review = await this.service.create(req.customer!.id, req.body);
    sendCreated(res, review);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const review = await this.service.update(
      req.params.id as string,
      req.customer!.id,
      req.body
    );
    sendSuccess(res, review);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string, req.customer!.id);
    sendNoContent(res);
  };

  getByProduct = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const { data, total } = await this.service.getByProduct(
      req.params.productId as string,
      pagination
    );
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  getSummary = async (req: Request, res: Response): Promise<void> => {
    const summary = await this.service.getSummary(req.params.productId as string);
    sendSuccess(res, summary);
  };

  // Admin
  adminList = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const filters = {
      status: req.query.status as string | undefined,
      productId: req.query.product_id as string | undefined,
    };
    const { data, total } = await this.service.listAll(filters, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  moderate = async (req: Request, res: Response): Promise<void> => {
    const review = await this.service.moderate(
      req.params.id as string,
      req.body.status,
      req.admin?.id
    );
    sendSuccess(res, review);
  };

  adminDelete = async (req: Request, res: Response): Promise<void> => {
    const review = await this.service.moderate(req.params.id as string, 'rejected', req.admin?.id);
    // Actually delete via repo through service
    await this.service.delete(req.params.id as string, review.customer_id);
    sendNoContent(res);
  };
}
