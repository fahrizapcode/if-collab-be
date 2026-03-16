import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

declare global {
    // eslint-disable-next-line no-var
    var prisma: PrismaClient | undefined;
}

export const prisma =
    global.prisma ||
    new PrismaClient({
        log: [
            { level: 'query', emit: 'event' },
            { level: 'error', emit: 'stdout' },
            { level: 'warn', emit: 'stdout' },
        ],
    });

if (process.env.NODE_ENV === 'development') {
    global.prisma = prisma;
}

prisma.$connect().then(() => {
    logger.info('✅ Database connected');
}).catch((err) => {
    logger.error('❌ Database connection failed', err);
    process.exit(1);
});
