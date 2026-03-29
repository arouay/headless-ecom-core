import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { WebhookService } from './webhook.service';
import { sendSuccess, sendCreated, sendNoContent, sendPaginated } from '../../shared/utils/response';
import { parsePagination, buildPaginatedResult } from '../../shared/utils/pagination';

@injectable()
export class WebhookController {
  constructor(@inject(WebhookService) private service: WebhookService) {}

  listEndpoints = async (_req: Request, res: Response): Promise<void> => {
    const endpoints = await this.service.listEndpoints();
    sendSuccess(res, endpoints);
  };

  createEndpoint = async (req: Request, res: Response): Promise<void> => {
    const endpoint = await this.service.createEndpoint(req.body);
    sendCreated(res, endpoint);
  };

  updateEndpoint = async (req: Request, res: Response): Promise<void> => {
    const endpoint = await this.service.updateEndpoint(req.params.id as string, req.body);
    sendSuccess(res, endpoint);
  };

  deleteEndpoint = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteEndpoint(req.params.id as string);
    sendNoContent(res);
  };

  listEvents = async (req: Request, res: Response): Promise<void> => {
    const pagination = parsePagination(req.query);
    const { data, total } = await this.service.getEvents(req.params.id as string, pagination);
    sendPaginated(res, buildPaginatedResult(data, total, pagination));
  };

  testEndpoint = async (req: Request, res: Response): Promise<void> => {
    const event = await this.service.testEndpoint(req.params.id as string);
    sendCreated(res, event);
  };
}
