import axios from 'axios';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { UserSession } from '../types/session.types.js';

export class AIService {
  private systemPrompt = `You are a helpful, professional, and friendly WhatsApp AI Assistant. 
Keep your responses concise, well-formatted, and suitable for WhatsApp mobile chat.
Use emojis where appropriate. If you are unsure or if the user asks for human assistance, guide them to select 'Support' from the menu.`;

  /**
   * Generate an AI response based on user input and conversation history
   */
  public async generateReply(session: UserSession, userMessage: string): Promise<string> {
    if (config.AI_PROVIDER === 'gemini' && config.GEMINI_API_KEY) {
      return this.callGemini(session, userMessage);
    } else if (config.AI_PROVIDER === 'openai' && config.OPENAI_API_KEY) {
      return this.callOpenAI(session, userMessage);
    }

    // Default intelligent fallback when no external API key is set
    return this.fallbackBot(userMessage, session.userName);
  }

  /**
   * Google Gemini AI REST integration
   */
  private async callGemini(session: UserSession, userMessage: string): Promise<string> {
    try {
      const contents = [
        {
          role: 'user',
          parts: [{ text: `System Instruction: ${this.systemPrompt}` }]
        },
        ...session.history.map((h) => ({
          role: h.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: h.content }]
        })),
        {
          role: 'user',
          parts: [{ text: userMessage }]
        }
      ];

      const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.AI_MODEL}:generateContent?key=${config.GEMINI_API_KEY}`;
      const response = await axios.post(
        url,
        { contents },
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
      );

      const reply =
        response.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "I'm here to help! How else may I assist you today?";

      return reply.trim();
    } catch (error: any) {
      logger.error('Gemini API call failed', {
        error: error?.response?.data || error.message
      });
      return "🤖 I'm currently having trouble processing that with AI. Type *menu* to see available options or contact support.";
    }
  }

  /**
   * OpenAI REST integration
   */
  private async callOpenAI(session: UserSession, userMessage: string): Promise<string> {
    try {
      const messages = [
        { role: 'system', content: this.systemPrompt },
        ...session.history.map((h) => ({
          role: h.role,
          content: h.content
        })),
        { role: 'user', content: userMessage }
      ];

      const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
          model: 'gpt-4o-mini',
          messages,
          max_tokens: 300,
          temperature: 0.7
        },
        {
          headers: {
            Authorization: `Bearer ${config.OPENAI_API_KEY}`,
            'Content-Type': 'application/json'
          },
          timeout: 15000
        }
      );

      const reply = response.data?.choices?.[0]?.message?.content || 'How can I assist you today?';
      return reply.trim();
    } catch (error: any) {
      logger.error('OpenAI API call failed', {
        error: error?.response?.data || error.message
      });
      return "🤖 I'm experiencing high traffic right now. Type *menu* to explore our options!";
    }
  }

  /**
   * Offline / Template Fallback Bot
   */
  private fallbackBot(userMessage: string, userName?: string): string {
    const lower = userMessage.toLowerCase().trim();

    if (lower.includes('hello') || lower.includes('hi') || lower.includes('hey')) {
      return `👋 Hi ${userName || 'there'}! I am your automated WhatsApp assistant.\n\nType *menu* to see available services or ask me a question!`;
    }

    if (lower.includes('price') || lower.includes('pricing') || lower.includes('cost')) {
      return `💰 *Pricing Plans:*\n\n1. *Starter:* Free for testing\n2. *Pro:* $29/mo with AI features\n3. *Enterprise:* Custom solutions\n\nType *menu* to get started.`;
    }

    if (lower.includes('support') || lower.includes('agent') || lower.includes('human')) {
      return `👨‍💼 A customer support agent will review your inquiry shortly. You can also email us at support@example.com.`;
    }

    return `🤖 Thank you for your message: "${userMessage}".\n\n💡 *Tip:* To configure live AI responses (Gemini / OpenAI), add your API key to your \`.env\` file.\n\nType *menu* to browse interactive options.`;
  }
}

export const aiService = new AIService();
