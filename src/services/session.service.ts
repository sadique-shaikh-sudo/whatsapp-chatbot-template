import { StepState, UserSession } from '../types/session.types.js';
import { logger } from '../utils/logger.js';

export class SessionService {
  private sessions: Map<string, UserSession> = new Map();
  private readonly sessionTtlMs = 1000 * 60 * 60 * 24; // 24 hours

  /**
   * Retrieve or initialize user session
   */
  public getOrCreateSession(userId: string, userName?: string): UserSession {
    const existing = this.sessions.get(userId);
    const now = Date.now();

    if (existing) {
      if (now - existing.lastInteractionAt > this.sessionTtlMs) {
        logger.info(`Session expired for user ${userId}, resetting.`);
        const freshSession: UserSession = {
          userId,
          userName: userName || existing.userName,
          currentStep: 'IDLE',
          data: {},
          lastInteractionAt: now,
          history: []
        };
        this.sessions.set(userId, freshSession);
        return freshSession;
      }

      existing.lastInteractionAt = now;
      if (userName && (existing.userName === 'Friend' || !existing.userName)) {
        existing.userName = userName;
      }
      return existing;
    }

    const newSession: UserSession = {
      userId,
      userName: userName || 'Friend',
      currentStep: 'IDLE',
      data: {},
      lastInteractionAt: now,
      history: []
    };

    this.sessions.set(userId, newSession);
    return newSession;
  }

  /**
   * Update session state step
   */
  public setStep(userId: string, step: StepState): void {
    const session = this.getOrCreateSession(userId);
    session.currentStep = step;
    session.lastInteractionAt = Date.now();
  }

  /**
   * Update session custom data
   */
  public updateData(userId: string, partialData: Record<string, any>): void {
    const session = this.getOrCreateSession(userId);
    session.data = { ...session.data, ...partialData };
    session.lastInteractionAt = Date.now();
  }

  /**
   * Record conversation turn in history (for AI context)
   */
  public appendHistory(userId: string, role: 'user' | 'assistant', content: string): void {
    const session = this.getOrCreateSession(userId);
    session.history.push({
      role,
      content,
      timestamp: Date.now()
    });

    // Keep history bounded to last 20 messages
    if (session.history.length > 20) {
      session.history = session.history.slice(-20);
    }
  }

  /**
   * Reset session
   */
  public resetSession(userId: string): void {
    const session = this.getOrCreateSession(userId);
    session.currentStep = 'IDLE';
    session.data = {};
    session.history = [];
    session.lastInteractionAt = Date.now();
  }

  /**
   * Get all active session IDs (for metrics)
   */
  public getActiveSessionsCount(): number {
    return this.sessions.size;
  }
}

export const sessionService = new SessionService();
