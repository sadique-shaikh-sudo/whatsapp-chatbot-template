export type StepState =
  | 'IDLE'
  | 'MAIN_MENU'
  | 'SERVICES_MENU'
  | 'AWAITING_FEEDBACK'
  | 'AWAITING_NAME'
  | 'AWAITING_EMAIL'
  | 'AI_CHAT_MODE'
  | 'HUMAN_HANDOFF';

export interface UserSession {
  userId: string;
  userName?: string;
  currentStep: StepState;
  data: Record<string, any>;
  lastInteractionAt: number;
  history: Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: number;
  }>;
}

export interface BotResponse {
  type: 'text' | 'button' | 'list' | 'image';
  text?: string;
  buttons?: Array<{ id: string; title: string }>;
  list?: {
    buttonTitle: string;
    sections: Array<{
      title: string;
      rows: Array<{ id: string; title: string; description?: string }>;
    }>;
  };
  imageUrl?: string;
  header?: string;
  footer?: string;
}
