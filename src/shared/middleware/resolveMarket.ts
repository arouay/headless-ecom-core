import type { Request, Response, NextFunction } from 'express';
import { container } from '../../container';
import { MarketService } from '../../modules/markets/market.service';

export async function resolveMarket(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const marketCode = req.headers['x-market'] as string | undefined;
    const service = container.resolve(MarketService);
    const market = await service.resolve(marketCode);

    req.market = {
      id: market.id,
      code: market.code,
      country_code: market.country_code,
      currency_code: market.currency_code,
    };

    next();
  } catch {
    // If market resolution fails, continue without market context
    // This allows non-market-dependent routes to still work
    next();
  }
}
