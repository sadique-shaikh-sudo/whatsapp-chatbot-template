import request from 'supertest';
import app from '../src/app.js';
import { config } from '../src/config/index.js';

describe('WhatsApp Webhook Endpoints', () => {
  describe('GET /webhook (Verification Challenge)', () => {
    it('should return challenge with 200 OK when verify token matches', async () => {
      const challenge = '1158201444';
      const response = await request(app)
        .get('/webhook')
        .query({
          'hub.mode': 'subscribe',
          'hub.verify_token': config.WHATSAPP_WEBHOOK_VERIFY_TOKEN,
          'hub.challenge': challenge
        });

      expect(response.status).toBe(200);
      expect(response.text).toBe(challenge);
    });

    it('should return 403 Forbidden when verify token does not match', async () => {
      const response = await request(app)
        .get('/webhook')
        .query({
          'hub.mode': 'subscribe',
          'hub.verify_token': 'wrong_token_here',
          'hub.challenge': '12345'
        });

      expect(response.status).toBe(403);
    });
  });

  describe('GET /health & /ready', () => {
    it('should return health status', async () => {
      const response = await request(app).get('/health');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('healthy');
      expect(response.body).toHaveProperty('uptime');
    });

    it('should return readiness probe', async () => {
      const response = await request(app).get('/ready');
      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ready');
    });
  });

  describe('POST /webhook (Inbound Payload)', () => {
    it('should accept valid WhatsApp webhook payload with 200 OK', async () => {
      const samplePayload = {
        object: 'whatsapp_business_account',
        entry: [
          {
            id: '123456789',
            changes: [
              {
                value: {
                  messaging_product: 'whatsapp',
                  metadata: {
                    display_phone_number: '15550001111',
                    phone_number_id: '100000000000000'
                  },
                  contacts: [
                    {
                      profile: { name: 'John Doe' },
                      wa_id: '15552223333'
                    }
                  ],
                  messages: [
                    {
                      from: '15552223333',
                      id: 'wamid.test_001',
                      timestamp: '1700000000',
                      type: 'text',
                      text: { body: 'hi' }
                    }
                  ]
                },
                field: 'messages'
              }
            ]
          }
        ]
      };

      const response = await request(app)
        .post('/webhook')
        .send(samplePayload);

      expect(response.status).toBe(200);
      expect(response.text).toBe('EVENT_RECEIVED');
    });
  });
});
