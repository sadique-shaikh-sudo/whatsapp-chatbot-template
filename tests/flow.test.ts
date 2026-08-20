import { jest } from '@jest/globals';
import { flowService } from '../src/services/flow.service.js';
import { sessionService } from '../src/services/session.service.js';
import { whatsappService } from '../src/services/whatsapp.service.js';

describe('Conversational Flow Service', () => {
  const testUserId = '15559998888';

  beforeEach(() => {
    sessionService.resetSession(testUserId);
    jest.spyOn(whatsappService, 'sendMessage').mockImplementation(async (payload) => ({
      messaging_product: 'whatsapp',
      contacts: [{ input: payload.to, wa_id: payload.to }],
      messages: [{ id: 'mock_msg_123' }]
    }));
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should initialize session and transition to MAIN_MENU on greeting', async () => {
    await flowService.handleMessage(
      {
        from: testUserId,
        id: 'msg_001',
        timestamp: '1700000000',
        type: 'text',
        text: { body: 'hello' }
      },
      'Test User'
    );

    const session = sessionService.getOrCreateSession(testUserId);
    expect(session.currentStep).toBe('MAIN_MENU');
    expect(session.userName).toBe('Test User');
    expect(whatsappService.sendMessage).toHaveBeenCalled();
  });

  it('should transition to SERVICES_MENU when services button is clicked', async () => {
    await flowService.handleMessage(
      {
        from: testUserId,
        id: 'msg_002',
        timestamp: '1700000001',
        type: 'interactive',
        interactive: {
          type: 'button_reply',
          button_reply: { id: 'btn_services', title: 'Explore Services' }
        }
      },
      'Test User'
    );

    const session = sessionService.getOrCreateSession(testUserId);
    expect(session.currentStep).toBe('SERVICES_MENU');
  });

  it('should transition through multi-step feedback form', async () => {
    // 1. Click feedback button
    await flowService.handleMessage(
      {
        from: testUserId,
        id: 'msg_003',
        timestamp: '1700000002',
        type: 'interactive',
        interactive: {
          type: 'button_reply',
          button_reply: { id: 'btn_feedback', title: 'Give Feedback' }
        }
      }
    );

    let session = sessionService.getOrCreateSession(testUserId);
    expect(session.currentStep).toBe('AWAITING_NAME');

    // 2. Send Name
    await flowService.handleMessage({
      from: testUserId,
      id: 'msg_004',
      timestamp: '1700000003',
      type: 'text',
      text: { body: 'Jordan' }
    });

    session = sessionService.getOrCreateSession(testUserId);
    expect(session.currentStep).toBe('AWAITING_FEEDBACK');
    expect(session.data.feedbackName).toBe('Jordan');

    // 3. Send Feedback
    await flowService.handleMessage({
      from: testUserId,
      id: 'msg_005',
      timestamp: '1700000004',
      type: 'text',
      text: { body: 'The chatbot template is fantastic!' }
    });

    session = sessionService.getOrCreateSession(testUserId);
    expect(session.currentStep).toBe('MAIN_MENU');
    expect(session.data.feedbackText).toBe('The chatbot template is fantastic!');
  });
});
