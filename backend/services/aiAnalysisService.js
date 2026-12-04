import AppError from '../utils/AppError.js';

/**
 * Interface for a future AI provider. Basic analysis always uses the local
 * rule-based engine, so no external service or API key is required.
 * Secrets, if added later, must stay in backend environment variables only.
 */
export const getAiStatus = () => ({
  configured: Boolean(process.env.AI_PROVIDER && process.env.AI_API_KEY),
  provider: process.env.AI_PROVIDER || null,
  mode: process.env.AI_PROVIDER && process.env.AI_API_KEY ? 'ai-ready' : 'rule-based',
});

export const analyzeWithAi = async () => {
  throw new AppError('AI analysis provider is not configured', 501);
};
