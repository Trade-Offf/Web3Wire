import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import healthRoutes from '@/routes/health';
import newsRoutes from '@/routes/news';
import sourcesRoutes from '@/routes/sources';
import tagsRoutes from '@/routes/tags';
import statsRoutes from '@/routes/stats';
import settingsRoutes from '@/routes/settings';
import CrawlerScheduler from '@/crawler/scheduler';
import { pingRedis, redis } from '@/services/redis';
import { prisma } from '@/database';
import { scheduleDailyCleanup } from '@/services/cleanup';

const PORT = parseInt(process.env.APP_PORT || process.env.PORT || '3000');
const HOST = process.env.HOST || '0.0.0.0';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true, credentials: true });
await app.register(helmet, { contentSecurityPolicy: false });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

await app.register(swagger, {
  openapi: {
    info: { title: 'Web3Wire API', version: '0.1.0' }
  }
});
await app.register(swaggerUi, { routePrefix: '/docs' });

await app.register(healthRoutes);
await app.register(newsRoutes);
await app.register(sourcesRoutes);
await app.register(tagsRoutes);
await app.register(statsRoutes);
await app.register(settingsRoutes);

app.setNotFoundHandler((request, reply) => {
  reply.status(404).send({ ok: false, error: 'Not Found', path: request.url });
});

app.setErrorHandler((err, _req, reply) => {
  app.log.error(err);
  reply.status(500).send({ ok: false, error: 'Internal Server Error' });
});

let scheduler: CrawlerScheduler | null = null;
let cancelDailyCleanup: (() => void) | null = null;

if (process.env.REDIS_URL) {
  try {
    const ok = await pingRedis();
    if (ok) {
      scheduler = new CrawlerScheduler();
      await scheduler.scheduleAll(parseInt(process.env.CRAWL_INTERVAL_MIN || '10'));
      app.log.info('Crawler scheduler started');
    } else {
      app.log.warn('Redis not reachable; skip starting crawler scheduler');
    }
  } catch (e) {
    app.log.warn({ err: e }, 'Failed to start crawler scheduler');
  }
} else {
  app.log.warn('REDIS_URL not set; skip starting crawler scheduler');
}

cancelDailyCleanup = scheduleDailyCleanup();

app.addHook('onClose', async () => {
  try {
    if (cancelDailyCleanup) cancelDailyCleanup();
    if (scheduler) await scheduler.close();
    await prisma.$disconnect();
    if (redis) await redis.quit();
  } catch {}
});

app.listen({ port: PORT, host: HOST }).then(() => {
  app.log.info(`listening on http://${HOST}:${PORT}`);
  app.log.info(`docs: http://${HOST}:${PORT}/docs`);
});
