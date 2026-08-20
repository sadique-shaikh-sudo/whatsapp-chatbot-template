import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('3000').transform((val) => parseInt(val, 10)),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'http', 'debug']).default('info'),

  // WhatsApp Cloud API
  WHATSAPP_TOKEN: z.string().default(''),
  WHATSAPP_PHONE_NUMBER_ID: z.string().default(''),
  WHATSAPP_BUSINESS_ACCOUNT_ID: z.string().default(''),
  WHATSAPP_API_VERSION: z.string().default('v20.0'),
  WHATSAPP_BASE_URL: z.string().default('https://graph.facebook.com'),

  // Webhook Security
  WHATSAPP_WEBHOOK_VERIFY_TOKEN: z.string().default('whatsapp_chatbot_verify_token_secure_123'),
  WHATSAPP_APP_SECRET: z.string().default(''),
  ENABLE_SIGNATURE_VERIFICATION: z
    .string()
    .default('false')
    .transform((val) => val === 'true'),

  // AI Integration
  AI_PROVIDER: z.enum(['gemini', 'openai', 'none']).default('none'),
  GEMINI_API_KEY: z.string().optional().default(''),
  OPENAI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().default('gemini-1.5-flash'),

  // Simulator
  ENABLE_SIMULATOR: z
    .string()
    .default('true')
    .transform((val) => val === 'true')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

export const config = parsed.data;
