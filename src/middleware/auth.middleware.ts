import { Request, Response, NextFunction } from 'express';
import { whatsappService } from '../services/whatsapp.service.js';
import { logger } from '../utils/logger.js';

export const verifyWebhookSignature = (req: Request, res: Response, next: NextFunction): void => {
  const signature = req.headers['x-hub-signature-256'] as string;
  const rawBody = (req as any).rawBody;

  if (rawBody && signature) {
    const isValid = whatsappService.verifySignature(rawBody, signature);
    if (!isValid) {
      logger.warn('Invalid webhook signature rejected');
      res.status(401).send('Invalid signature');
      return;
    }
  }

  next();
};
