import type { Request, Response, NextFunction } from 'express';
import { ClientService } from './client.service.js';

export class ClientController {
  static async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!._id;
      const result = await ClientService.listClients(userId, req.query as any);
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!._id;
      const client = await ClientService.getClientById(userId, String(req.params.id));
      res.status(200).json({
        success: true,
        data: client,
      });
    } catch (err) {
      next(err);
    }
  }

  static async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!._id;
      const history = await ClientService.getClientHistory(userId, String(req.params.id));
      res.status(200).json({
        success: true,
        data: { items: history },
      });
    } catch (err) {
      next(err);
    }
  }

  static async restoreSnapshot(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = req.user!._id;
      const result = await ClientService.restoreLatestSnapshot(userId, String(req.params.id));
      res.status(200).json({
        success: true,
        data: result,
      });
    } catch (err) {
      next(err);
    }
  }
}
