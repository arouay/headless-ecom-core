import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { AddressService } from './address.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class AddressController {
  constructor(@inject(AddressService) private service: AddressService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const addresses = await this.service.list(req.customer!.id);
    sendSuccess(res, addresses);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const address = await this.service.create(req.customer!.id, req.body);
    sendCreated(res, address);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const address = await this.service.update(
      req.params.id as string,
      req.customer!.id,
      req.body
    );
    sendSuccess(res, address);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string, req.customer!.id);
    sendNoContent(res);
  };
}
