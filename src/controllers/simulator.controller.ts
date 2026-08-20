import { Request, Response } from 'express';
import { InboundMessage, OutboundMessagePayload } from '../types/whatsapp.types.js';
import { flowService } from '../services/flow.service.js';
import { sessionService } from '../services/session.service.js';
import { whatsappService } from '../services/whatsapp.service.js';
import { logger } from '../utils/logger.js';

export class SimulatorController {
  /**
   * Process simulated user message and capture bot output
   */
  public async handleSimulatedMessage(req: Request, res: Response): Promise<void> {
    const { userId = 'simulator_user_1', userName = 'Local Tester', text, actionId, actionType } = req.body;

    if (!text && !actionId) {
      res.status(400).json({ error: 'Text or actionId is required' });
      return;
    }

    const capturedOutboundMessages: OutboundMessagePayload[] = [];

    // Temporary hook onto sendMessage for the duration of this request
    const originalSendMessage = whatsappService.sendMessage.bind(whatsappService);
    whatsappService.sendMessage = async (payload: OutboundMessagePayload) => {
      capturedOutboundMessages.push(payload);
      return originalSendMessage(payload);
    };

    try {
      let inbound: InboundMessage;

      if (actionType === 'button_reply' && actionId) {
        inbound = {
          from: userId,
          id: `sim_msg_${Date.now()}`,
          timestamp: String(Math.floor(Date.now() / 1000)),
          type: 'interactive',
          interactive: {
            type: 'button_reply',
            button_reply: {
              id: actionId,
              title: text || actionId
            }
          }
        };
      } else if (actionType === 'list_reply' && actionId) {
        inbound = {
          from: userId,
          id: `sim_msg_${Date.now()}`,
          timestamp: String(Math.floor(Date.now() / 1000)),
          type: 'interactive',
          interactive: {
            type: 'list_reply',
            list_reply: {
              id: actionId,
              title: text || actionId
            }
          }
        };
      } else {
        inbound = {
          from: userId,
          id: `sim_msg_${Date.now()}`,
          timestamp: String(Math.floor(Date.now() / 1000)),
          type: 'text',
          text: {
            body: text
          }
        };
      }

      await flowService.handleMessage(inbound, userName);

      const session = sessionService.getOrCreateSession(userId, userName);

      res.status(200).json({
        success: true,
        sessionState: session.currentStep,
        responses: capturedOutboundMessages
      });
    } catch (error: any) {
      logger.error('Error in simulator execution', error);
      res.status(500).json({ error: error.message });
    } finally {
      whatsappService.sendMessage = originalSendMessage;
    }
  }

  /**
   * Get current session info for simulator
   */
  public getSession(req: Request, res: Response): void {
    const userId = (req.query.userId as string) || 'simulator_user_1';
    const session = sessionService.getOrCreateSession(userId);
    res.json({ session });
  }

  /**
   * Reset session in simulator
   */
  public resetSession(req: Request, res: Response): void {
    const userId = (req.body.userId as string) || 'simulator_user_1';
    sessionService.resetSession(userId);
    res.json({ success: true, message: 'Session reset' });
  }
}

export const simulatorController = new SimulatorController();
