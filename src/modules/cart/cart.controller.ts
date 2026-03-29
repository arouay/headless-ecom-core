import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { CartService } from './cart.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class CartController {
  constructor(@inject(CartService) private service: CartService) {}

  async getOrCreateCart(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;
    const cart = await this.service.getOrCreateCart(customerId, sessionId);
    sendCreated(res, cart);
  }

  async getCart(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;

    const cart = await this.service.getOrCreateCart(customerId, sessionId);
    sendSuccess(res, cart);
  }

  async addItem(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;
    const { variant_id, quantity } = req.body;

    const cartWithItems = await this.service.getOrCreateCart(customerId, sessionId);
    const updatedCart = await this.service.addItem(cartWithItems.id, variant_id, quantity);
    sendCreated(res, updatedCart);
  }

  async updateItem(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;
    const itemId = req.params.itemId as string;
    const { quantity } = req.body;

    const cartWithItems = await this.service.getOrCreateCart(customerId, sessionId);
    const updatedCart = await this.service.updateItem(cartWithItems.id, itemId, quantity);
    sendSuccess(res, updatedCart);
  }

  async removeItem(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;
    const itemId = req.params.itemId as string;

    const cartWithItems = await this.service.getOrCreateCart(customerId, sessionId);
    const updatedCart = await this.service.removeItem(cartWithItems.id, itemId);
    sendSuccess(res, updatedCart);
  }

  async applyCoupon(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;
    const { code } = req.body;

    const cartWithItems = await this.service.getOrCreateCart(customerId, sessionId);
    const updatedCart = await this.service.applyCoupon(cartWithItems.id, code);
    sendSuccess(res, updatedCart);
  }

  async removeCoupon(req: Request, res: Response): Promise<void> {
    const customerId = req.customer?.id;
    const sessionId = req.sessionId;

    const cartWithItems = await this.service.getOrCreateCart(customerId, sessionId);
    const updatedCart = await this.service.removeCoupon(cartWithItems.id);
    sendSuccess(res, updatedCart);
  }
}
