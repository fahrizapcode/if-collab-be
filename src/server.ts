import 'dotenv/config';
import { createServer } from 'http';
import app from './app';
import { setupSocket } from './sockets';
import { logger } from './config/logger';
import { startDeadlineChecker } from './modules/notifications/deadline-checker.service';

const PORT = process.env.PORT || 4000;

const httpServer = createServer(app);
setupSocket(httpServer);

// Start periodic deadline checks
startDeadlineChecker();

httpServer.listen(PORT, () => {
    logger.info(`🚀 IF-Collab API running on http://localhost:${PORT}`);
    logger.info(`   Environment: ${process.env.NODE_ENV}`);
});
