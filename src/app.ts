import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import { config } from './config/index.js';
import { requestLogger } from './middleware/logger.middleware.js';
import { errorHandler } from './middleware/error.middleware.js';
import { verifyWebhookSignature } from './middleware/auth.middleware.js';
import { webhookController } from './controllers/webhook.controller.js';
import { simulatorController } from './controllers/simulator.controller.js';
import { getHealth, getReady } from './controllers/health.controller.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

// Security headers with relaxed CSP for local simulator assets
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
  })
);

app.use(cors());

// Capture raw body for HMAC signature verification
app.use(
  express.json({
    verify: (req: Request, res: Response, buf: Buffer) => {
      (req as any).rawBody = buf;
    }
  })
);
app.use(express.urlencoded({ extended: true }));

// Request Logger
app.use(requestLogger);

// Rate limiter for webhooks & simulator endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' }
});
app.use('/webhook', apiLimiter);
app.use('/api', apiLimiter);

// Health check endpoints
app.get('/health', getHealth);
app.get('/ready', getReady);

// WhatsApp Meta Webhook Endpoints
app.get('/webhook', webhookController.verify.bind(webhookController));
app.post('/webhook', verifyWebhookSignature, webhookController.handleWebhook.bind(webhookController));

// Interactive Simulator Routes & Static UI
if (config.ENABLE_SIMULATOR) {
  const publicDir = path.join(__dirname, '../public');
  app.use('/simulator', express.static(publicDir));
  app.get('/', (req: Request, res: Response) => {
    res.redirect('/simulator');
  });

  app.post('/api/simulator/send', simulatorController.handleSimulatedMessage.bind(simulatorController));
  app.get('/api/simulator/session', simulatorController.getSession.bind(simulatorController));
  app.post('/api/simulator/reset', simulatorController.resetSession.bind(simulatorController));
} else {
  app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'WhatsApp Chatbot API is online' });
  });
}

// 404 Handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint Not Found' });
});

// Global Error Handler
app.use(errorHandler);

export default app;
