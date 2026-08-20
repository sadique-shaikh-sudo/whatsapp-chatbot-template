import { Request, Response } from 'express';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { WhatsAppWebhookBody } from '../types/whatsapp.types.js';
import { flowService } from '../services/flow.service.js';
import { whatsappService } from '../services/whatsapp.service.js';

export class WebhookController {
  /**
   * Meta Webhook Verification Endpoint (GET /webhook)
   */
  public verify(req: Request, res: Response): void {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];

    if (mode === 'subscribe' && token === config.WHATSAPP_WEBHOOK_VERIFY_TOKEN) {
      logger.info('Meta Webhook verified successfully!');
      res.status(200).send(challenge);
    } else {
      logger.warn('Webhook verification token mismatch or invalid mode', { mode, token });
      res.status(403).send('Forbidden: Token mismatch');
    }
  }

  /**
   * Meta Inbound Webhook Event Handler (POST /webhook)
   */
  public async handleWebhook(req: Request, res: Response): Promise<void> {
    const body = req.body as WhatsAppWebhookBody;

    // Immediately respond with 200 OK as required by Meta webhook architecture
    res.status(200).send('EVENT_RECEIVED');

    if (body.object !== 'whatsapp_business_account') {
      logger.debug('Ignoring non-whatsapp webhook payload');
      return;
    }

    try {
      for (const entry of body.entry || []) {
        for (const change of entry.changes || []) {
          const value = change.value;
          if (!value) continue;

          // Process delivery/read statuses
          if (value.statuses && value.statuses.length > 0) {
            for (const status of value.statuses) {
              logger.debug(`Message Status Update: ${status.id} -> ${status.status}`);
            }
          }

          // Process inbound messages
          if (value.messages && value.messages.length > 0) {
            const contactName = value.contacts?.[0]?.profile?.name;

            for (const message of value.messages) {
              // Mark message as read
              whatsappService.markAsRead(message.id).catch((err) => {
                logger.error('Failed to mark message read in background', err);
              });

              // Process conversational flow
              await flowService.handleMessage(message, contactName);
            }
          }
        }
      }
    } catch (error: any) {
      logger.error('Error handling webhook payload', {
        error: error.message,
        stack: error.stack
      });
    }
  }
}

export const webhookController = new WebhookController();
