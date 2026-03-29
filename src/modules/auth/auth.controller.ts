import { injectable, inject } from 'tsyringe';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { sendSuccess, sendCreated, sendNoContent } from '../../shared/utils/response';

@injectable()
export class AuthController {
  constructor(@inject(AuthService) private service: AuthService) {}

  registerCustomer = async (req: Request, res: Response): Promise<void> => {
    const result = await this.service.registerCustomer(req.body);
    sendCreated(res, result);
  };

  loginCustomer = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const result = await this.service.loginCustomer(email, password);
    sendSuccess(res, result);
  };

  loginAdmin = async (req: Request, res: Response): Promise<void> => {
    const { email, password } = req.body;
    const result = await this.service.loginAdmin(email, password);
    sendSuccess(res, result);
  };

  refreshCustomerToken = async (req: Request, res: Response): Promise<void> => {
    const { refresh_token } = req.body;
    const tokens = await this.service.refreshToken(refresh_token, 'customer');
    sendSuccess(res, tokens);
  };

  refreshAdminToken = async (req: Request, res: Response): Promise<void> => {
    const { refresh_token } = req.body;
    const tokens = await this.service.refreshToken(refresh_token, 'admin');
    sendSuccess(res, tokens);
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const { refresh_token } = req.body;
    await this.service.logout(refresh_token);
    sendNoContent(res);
  };

  forgotPassword = async (req: Request, res: Response): Promise<void> => {
    const { email } = req.body;
    const result = await this.service.forgotPassword(email, 'customer');
    // In production, send email instead of returning token
    sendSuccess(res, { message: 'If an account exists, a reset link has been sent', resetToken: result.resetToken });
  };

  resetPassword = async (req: Request, res: Response): Promise<void> => {
    const { token, password } = req.body;
    await this.service.resetPassword(token, password);
    sendSuccess(res, { message: 'Password has been reset successfully' });
  };
}
