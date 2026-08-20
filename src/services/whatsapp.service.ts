import axios, { AxiosInstance } from 'axios';
import crypto from 'crypto';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import {
  OutboundMessagePayload,
  SendMessageResponse,
  OutboundButton,
  OutboundListSection
} from '../types/whatsapp.types.js';

export class WhatsAppService {
  private httpClient: AxiosInstance;

  constructor() {
    this.httpClient = axios.create({
      baseURL: `${config.WHATSAPP_BASE_URL}/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}`,
      headers: {
        Authorization: `Bearer ${config.WHATSAPP_TOKEN}`,
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });
  }

  /**
   * Verify HMAC-SHA256 Webhook Signature from Meta
   */
  public verifySignature(payload: string | Buffer, signatureHeader: string): boolean {
    if (!config.ENABLE_SIGNATURE_VERIFICATION) {
      return true;
    }

    if (!config.WHATSAPP_APP_SECRET) {
      logger.warn('WHATSAPP_APP_SECRET is not configured; signature verification skipped');
      return true;
    }

    if (!signatureHeader || !signatureHeader.startsWith('sha256=')) {
      return false;
    }

    const signature = signatureHeader.substring(7);
    const expectedSignature = crypto
      .createHmac('sha256', config.WHATSAPP_APP_SECRET)
      .update(payload)
      .digest('hex');

    return crypto.timingSafeEqual(
      Buffer.from(signature, 'utf8'),
      Buffer.from(expectedSignature, 'utf8')
    );
  }

  /**
   * Mark incoming message as read
   */
  public async markAsRead(messageId: string): Promise<boolean> {
    if (!config.WHATSAPP_TOKEN || config.WHATSAPP_TOKEN === 'test_access_token') {
      logger.debug(`[Mock] Mark message ${messageId} as read`);
      return true;
    }

    try {
      await this.httpClient.post('/messages', {
        messaging_product: 'whatsapp',
        status: 'read',
        message_id: messageId
      });
      return true;
    } catch (error: any) {
      logger.error('Failed to mark message as read', {
        messageId,
        error: error?.response?.data || error.message
      });
      return false;
    }
  }

  /**
   * Send text message to user
   */
  public async sendText(to: string, text: string, previewUrl = false): Promise<SendMessageResponse | null> {
    const payload: OutboundMessagePayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: previewUrl,
        body: text
      }
    };

    return this.sendMessage(payload);
  }

  /**
   * Send interactive reply buttons (max 3 buttons)
   */
  public async sendButtons(
    to: string,
    bodyText: string,
    buttons: Array<{ id: string; title: string }>,
    headerText?: string,
    footerText?: string
  ): Promise<SendMessageResponse | null> {
    const formattedButtons: OutboundButton[] = buttons.slice(0, 3).map((btn) => ({
      type: 'reply',
      reply: {
        id: btn.id,
        title: btn.title.slice(0, 20)
      }
    }));

    const payload: OutboundMessagePayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'button',
        ...(headerText ? { header: { type: 'text', text: headerText } } : {}),
        body: { text: bodyText },
        ...(footerText ? { footer: { text: footerText } } : {}),
        action: {
          buttons: formattedButtons
        }
      }
    };

    return this.sendMessage(payload);
  }

  /**
   * Send interactive list menu
   */
  public async sendList(
    to: string,
    bodyText: string,
    buttonTitle: string,
    sections: OutboundListSection[],
    headerText?: string,
    footerText?: string
  ): Promise<SendMessageResponse | null> {
    const payload: OutboundMessagePayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'list',
        ...(headerText ? { header: { type: 'text', text: headerText } } : {}),
        body: { text: bodyText },
        ...(footerText ? { footer: { text: footerText } } : {}),
        action: {
          button: buttonTitle.slice(0, 20),
          sections
        }
      }
    };

    return this.sendMessage(payload);
  }

  /**
   * Send image message
   */
  public async sendImage(to: string, imageUrl: string, caption?: string): Promise<SendMessageResponse | null> {
    const payload: OutboundMessagePayload = {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'image',
      image: {
        link: imageUrl,
        ...(caption ? { caption } : {})
      }
    };

    return this.sendMessage(payload);
  }

  /**
   * Core dispatch method
   */
  public async sendMessage(payload: OutboundMessagePayload): Promise<SendMessageResponse | null> {
    if (!config.WHATSAPP_TOKEN || config.WHATSAPP_TOKEN === 'test_access_token') {
      logger.info('[Simulated / Dev WhatsApp Send]', {
        to: payload.to,
        type: payload.type,
        preview: payload.text?.body || payload.interactive?.body.text
      });
      return {
        messaging_product: 'whatsapp',
        contacts: [{ input: payload.to, wa_id: payload.to }],
        messages: [{ id: `wamid_sim_${Date.now()}` }]
      };
    }

    try {
      const response = await this.httpClient.post<SendMessageResponse>('/messages', payload);
      logger.info('WhatsApp message sent successfully', {
        to: payload.to,
        type: payload.type,
        messageId: response.data?.messages?.[0]?.id
      });
      return response.data;
    } catch (error: any) {
      logger.error('WhatsApp API send error', {
        to: payload.to,
        status: error?.response?.status,
        data: error?.response?.data || error.message
      });
      throw error;
    }
  }
}

export const whatsappService = new WhatsAppService();
