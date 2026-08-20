import { Request, Response } from 'express';
import { sessionService } from '../services/session.service.js';

export const getHealth = (req: Request, res: Response): void => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    activeSessions: sessionService.getActiveSessionsCount()
  });
};

export const getReady = (req: Request, res: Response): void => {
  res.status(200).json({
    status: 'ready',
    ready: true
  });
};
