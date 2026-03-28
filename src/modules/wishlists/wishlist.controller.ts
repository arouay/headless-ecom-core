import { injectable, inject } from 'tsyringe';
import { Request, Response } from 'express';
import { WishlistService } from './wishlist.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class WishlistController {
  constructor(@inject(WishlistService) private service: WishlistService) {}

  list = async (req: Request, res: Response): Promise<void> => {
    const wishlists = await this.service.getWishlists(req.customer!.id);
    sendSuccess(res, wishlists);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const wishlist = await this.service.create(req.customer!.id, req.body.name);
    sendCreated(res, wishlist);
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    const wishlist = await this.service.getWishlist(req.params.id as string, req.customer!.id);
    sendSuccess(res, wishlist);
  };

  delete = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(req.params.id as string, req.customer!.id);
    sendNoContent(res);
  };

  addItem = async (req: Request, res: Response): Promise<void> => {
    const item = await this.service.addItem(
      req.params.id as string,
      req.customer!.id,
      req.body.product_id,
      req.body.variant_id
    );
    sendCreated(res, item);
  };

  removeItem = async (req: Request, res: Response): Promise<void> => {
    await this.service.removeItem(
      req.params.id as string,
      req.customer!.id,
      req.params.itemId as string
    );
    sendNoContent(res);
  };
}
