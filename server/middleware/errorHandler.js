import { AiToolError } from '../services/aiAssistantTools.js';
import { WorkflowError } from '../services/emailWorkflow.js';
import { AgentExecutionError } from '../services/geminiAgent.js';
import { GmailServiceError } from '../services/gmailService.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof GmailServiceError) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code,
      requiresReconnect: Boolean(err.requiresReconnect),
    });
  }

  if (
    err instanceof WorkflowError ||
    err instanceof AgentExecutionError ||
    err instanceof AiToolError
  ) {
    return res.status(err.statusCode).json({
      error: err.message,
      code: err.code || 'APP_ERROR',
    });
  }

  const safeMessage =
    err?.name === 'MongooseServerSelectionError'
      ? 'Database connection failed. Please check MongoDB Atlas configuration and network access.'
      : err?.message || 'An unexpected server error occurred.';

  console.error('[NovaAgent Error]', err?.name || 'Error', safeMessage);

  return res.status(err?.statusCode || 500).json({
    error:
      process.env.NODE_ENV === 'production' && !err?.statusCode
        ? 'An internal server error occurred. Please try again.'
        : safeMessage,
  });
}
