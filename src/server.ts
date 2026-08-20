import app from './app.js';
import { config } from './config/index.js';
import { logger } from './utils/logger.js';

const server = app.listen(config.PORT, () => {
  logger.info('=====================================================');
  logger.info(`🚀 WhatsApp Chatbot Server started on port ${config.PORT}`);
  logger.info(`📱 Environment: ${config.NODE_ENV}`);
  logger.info(`🌐 Webhook URL: http://localhost:${config.PORT}/webhook`);
  if (config.ENABLE_SIMULATOR) {
    logger.info(`💬 Web Simulator: http://localhost:${config.PORT}/simulator`);
  }
  logger.info('=====================================================');
});

// Graceful shutdown handling
const handleShutdown = (signal: string) => {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  server.close(() => {
    logger.info('HTTP server closed. Exiting process.');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Forced shutdown due to timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGINT', () => handleShutdown('SIGINT'));
process.on('SIGTERM', () => handleShutdown('SIGTERM'));
