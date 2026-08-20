import { InboundMessage } from '../types/whatsapp.types.js';
import { sessionService } from './session.service.js';
import { whatsappService } from './whatsapp.service.js';
import { aiService } from './ai.service.js';
import { logger } from '../utils/logger.js';

export class FlowService {
  /**
   * Main entry point for processing an inbound message
   */
  public async handleMessage(message: InboundMessage, userName?: string): Promise<void> {
    const from = message.from;
    const session = sessionService.getOrCreateSession(from, userName);

    // Extract text content or interactive payload
    let textInput = '';
    let actionId = '';

    if (message.type === 'text' && message.text) {
      textInput = message.text.body.trim();
    } else if (message.type === 'interactive') {
      if (message.interactive?.type === 'button_reply' && message.interactive.button_reply) {
        actionId = message.interactive.button_reply.id;
        textInput = message.interactive.button_reply.title;
      } else if (message.interactive?.type === 'list_reply' && message.interactive.list_reply) {
        actionId = message.interactive.list_reply.id;
        textInput = message.interactive.list_reply.title;
      }
    } else if (message.type === 'button' && message.button) {
      actionId = message.button.payload;
      textInput = message.button.text;
    }

    logger.info(`Processing message from ${from}`, {
      step: session.currentStep,
      textInput,
      actionId,
      type: message.type
    });

    // Global reset / main menu command triggers
    const lowerText = textInput.toLowerCase();
    if (lowerText === 'menu' || lowerText === 'hi' || lowerText === 'hello' || lowerText === 'start' || actionId === 'btn_main_menu') {
      sessionService.setStep(from, 'MAIN_MENU');
      await this.sendMainMenu(from, session.userName);
      return;
    }

    if (lowerText === 'reset' || lowerText === 'cancel') {
      sessionService.resetSession(from);
      await whatsappService.sendText(from, '🔄 Session has been reset. Type *menu* anytime to start over.');
      return;
    }

    // Step state routing
    switch (session.currentStep) {
      case 'IDLE':
      case 'MAIN_MENU':
        await this.handleMainMenuState(from, textInput, actionId);
        break;

      case 'SERVICES_MENU':
        await this.handleServicesState(from, textInput, actionId);
        break;

      case 'AWAITING_NAME':
        await this.handleAwaitingName(from, textInput);
        break;

      case 'AWAITING_FEEDBACK':
        await this.handleAwaitingFeedback(from, textInput);
        break;

      case 'AI_CHAT_MODE':
        await this.handleAIChatMode(from, textInput, actionId);
        break;

      case 'HUMAN_HANDOFF':
        await whatsappService.sendText(
          from,
          "👨‍💼 You are currently in the agent queue. An agent will contact you shortly.\n\nType *menu* to exit back to the main menu."
        );
        break;

      default:
        await this.sendMainMenu(from, session.userName);
        break;
    }
  }

  /**
   * Sends the interactive Main Menu with buttons
   */
  public async sendMainMenu(to: string, userName?: string): Promise<void> {
    const greeting = userName ? `Hello *${userName}*!` : 'Hello!';
    const body = `${greeting} Welcome to our WhatsApp Service Bot.\n\nHow can we help you today? Please select an option below:`;

    await whatsappService.sendButtons(
      to,
      body,
      [
        { id: 'btn_services', title: '📦 Explore Services' },
        { id: 'btn_ai_chat', title: '🤖 Ask AI Assistant' },
        { id: 'btn_feedback', title: '📝 Give Feedback' }
      ],
      '👋 Welcome to Our Assistant',
      'Select a button or type your question'
    );
  }

  /**
   * Handler for Main Menu choices
   */
  private async handleMainMenuState(to: string, text: string, actionId: string): Promise<void> {
    if (actionId === 'btn_services' || text.toLowerCase().includes('service')) {
      sessionService.setStep(to, 'SERVICES_MENU');
      await this.sendServicesList(to);
      return;
    }

    if (actionId === 'btn_ai_chat' || text.toLowerCase().includes('ai')) {
      sessionService.setStep(to, 'AI_CHAT_MODE');
      await whatsappService.sendText(
        to,
        "🤖 *AI Assistant Mode Activated!*\n\nYou can now ask me any question directly. Send *menu* anytime to return."
      );
      return;
    }

    if (actionId === 'btn_feedback' || text.toLowerCase().includes('feedback')) {
      sessionService.setStep(to, 'AWAITING_NAME');
      await whatsappService.sendText(
        to,
        "📝 *Feedback Form*\n\nWe'd love to hear from you! First, please tell us your name:"
      );
      return;
    }

    // Default to AI assistant response if none of the buttons matched
    const session = sessionService.getOrCreateSession(to);
    sessionService.appendHistory(to, 'user', text);
    const reply = await aiService.generateReply(session, text);
    sessionService.appendHistory(to, 'assistant', reply);
    await whatsappService.sendText(to, reply);
  }

  /**
   * Sends interactive list of services
   */
  private async sendServicesList(to: string): Promise<void> {
    await whatsappService.sendList(
      to,
      "Here are the core solutions and services we provide. Tap the button below to view details:",
      "View Solutions",
      [
        {
          title: "💻 Development",
          rows: [
            { id: "srv_whatsapp", title: "WhatsApp Chatbots", description: "Meta Cloud API & automation bots" },
            { id: "srv_web", title: "Full-Stack Web Apps", description: "Modern React, Next.js & Node.js" },
            { id: "srv_mobile", title: "Mobile Apps", description: "Cross-platform iOS and Android apps" }
          ]
        },
        {
          title: "☁️ Cloud & AI",
          rows: [
            { id: "srv_ai", title: "Custom AI & LLMs", description: "Gemini, OpenAI & Claude integrations" },
            { id: "srv_cloud", title: "DevOps & Cloud", description: "Docker, Kubernetes & AWS deployments" }
          ]
        }
      ],
      "🚀 Our Services & Solutions",
      "Tap 'View Solutions' to choose"
    );
  }

  /**
   * Handler for service selection
   */
  private async handleServicesState(to: string, text: string, actionId: string): Promise<void> {
    const serviceDetails: Record<string, string> = {
      srv_whatsapp: "📱 *WhatsApp Chatbots:*\nWe build high-performance, automated WhatsApp bots using the official Meta Cloud API with rich menus, payment links, and CRM integrations.",
      srv_web: "🌐 *Full-Stack Web Apps:*\nFast, responsive web applications built with TypeScript, React/Next.js, Tailwind CSS, and scalable backends.",
      srv_mobile: "📱 *Mobile Apps:*\nNative-like cross-platform mobile apps for iOS and Android built with React Native / Flutter.",
      srv_ai: "🧠 *Custom AI & LLMs:*\nIntelligent chatbots, RAG knowledge bases, and autonomous agents powered by Gemini and OpenAI.",
      srv_cloud: "☁️ *DevOps & Cloud:*\nCI/CD pipelines, Docker containerization, and reliable multi-region cloud deployments."
    };

    if (actionId && serviceDetails[actionId]) {
      await whatsappService.sendText(to, serviceDetails[actionId]);
      await whatsappService.sendButtons(
        to,
        "Would you like to speak to an agent about this service or return to the main menu?",
        [
          { id: "btn_support", title: "👨‍💼 Speak to Agent" },
          { id: "btn_main_menu", title: "🏠 Main Menu" }
        ]
      );
      return;
    }

    if (actionId === 'btn_support') {
      sessionService.setStep(to, 'HUMAN_HANDOFF');
      await whatsappService.sendText(
        to,
        "👨‍💼 *Agent Connected*\nA support specialist has been notified and will be with you shortly."
      );
      return;
    }

    // Default fallback
    await this.sendMainMenu(to);
  }

  /**
   * Multi-step Form: Name capture
   */
  private async handleAwaitingName(to: string, name: string): Promise<void> {
    if (!name || name.length < 2) {
      await whatsappService.sendText(to, "Please enter a valid name (at least 2 characters):");
      return;
    }

    sessionService.updateData(to, { feedbackName: name });
    sessionService.setStep(to, 'AWAITING_FEEDBACK');
    await whatsappService.sendText(
      to,
      `Thanks *${name}*! Please type your feedback, suggestion, or question:`
    );
  }

  /**
   * Multi-step Form: Feedback capture & confirmation
   */
  private async handleAwaitingFeedback(to: string, feedback: string): Promise<void> {
    const session = sessionService.getOrCreateSession(to);
    const feedbackName = session.data.feedbackName || 'Anonymous';

    sessionService.updateData(to, { feedbackText: feedback });
    sessionService.setStep(to, 'MAIN_MENU');

    await whatsappService.sendText(
      to,
      `✅ *Thank you, ${feedbackName}!* Your feedback has been received:\n\n💬 "${feedback}"\n\nOur team values your input!`
    );

    await this.sendMainMenu(to, feedbackName);
  }

  /**
   * Conversational AI Assistant Mode
   */
  private async handleAIChatMode(to: string, text: string, actionId: string): Promise<void> {
    if (actionId === 'btn_main_menu' || text.toLowerCase() === 'exit') {
      sessionService.setStep(to, 'MAIN_MENU');
      await this.sendMainMenu(to);
      return;
    }

    const session = sessionService.getOrCreateSession(to);
    sessionService.appendHistory(to, 'user', text);

    const reply = await aiService.generateReply(session, text);
    sessionService.appendHistory(to, 'assistant', reply);

    await whatsappService.sendText(to, reply);
  }
}

export const flowService = new FlowService();
