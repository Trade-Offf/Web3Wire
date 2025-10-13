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
import { readFile } from 'fs/promises';
import path from 'path';

const PORT = parseInt(process.env.APP_PORT || process.env.PORT || '3000');
const HOST = process.env.HOST || '0.0.0.0';

const app = Fastify({ logger: true });

await app.register(cors, { origin: true, credentials: true });
await app.register(helmet, { contentSecurityPolicy: false });
await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });

await app.register(swagger, {
  openapi: {
    info: { title: 'Web3Wire API', version: '0.1.0', description: 'Open-source news aggregation and management API' },
    tags: [
      { name: 'Health', description: 'Health check' },
      { name: 'News', description: 'News queries' },
      { name: 'Sources', description: 'Sources management' },
      { name: 'Tags', description: 'Tags and rules' },
      { name: 'Stats', description: 'System statistics' },
      { name: 'Settings', description: 'System settings' }
    ]
  }
});
await app.register(swaggerUi, { routePrefix: '/docs' });

await app.register(healthRoutes);
await app.register(newsRoutes);
await app.register(sourcesRoutes);
await app.register(tagsRoutes);
await app.register(statsRoutes);
await app.register(settingsRoutes);

// Export raw OpenAPI document
app.get('/openapi.json', async (_req, reply) => {
  const spec = app.swagger();
  reply.type('application/json').send(spec);
});

// Manager UI routes
app.get('/manager', async (_req, reply) => {
  try {
    const filePath = path.resolve(process.cwd(), 'public/manager/index.html');
    const html = await readFile(filePath, 'utf8');
    reply.type('text/html; charset=utf-8').send(html);
  } catch {
    reply.code(404).type('text/plain').send('Manager UI not found');
  }
});

app.get('/manager/static/_auth-config.js', async (_req, reply) => {
  const user = process.env.MANAGER_USER || '';
  const pass = process.env.MANAGER_PASS || '';
  const pin = process.env.MANAGER_PIN || '';
  const js = `window.MGR_AUTH_CFG = { user: ${JSON.stringify(user)}, pass: ${JSON.stringify(pass)}, pin: ${JSON.stringify(pin)} };`;
  reply.type('text/javascript; charset=utf-8').send(js);
});

app.get('/manager/static/*', async (request: any, reply: any) => {
  try {
    const urlPath = String(request.url || '');
    const pathNoQuery = (urlPath.split('?')[0] || urlPath);
    const pathname = (pathNoQuery.split('#')[0] || pathNoQuery);
    const rel = pathname.replace(/^\/manager\/static\//, '');
    const safeRel = rel.replace(/\.+/g, '');
    const absRoot = path.resolve(process.cwd(), 'public/manager');
    const absPath = path.resolve(absRoot, safeRel);
    if (!absPath.startsWith(absRoot)) { reply.code(403).type('text/plain').send('Forbidden'); return; }
    const buf = await readFile(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const mime = ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.svg' ? 'image/svg+xml' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.gif' ? 'image/gif' : ext === '.ico' ? 'image/x-icon' : 'application/octet-stream';
    reply.type(`${mime}; charset=utf-8`).send(buf);
  } catch {
    reply.code(404).type('text/plain').send('Not found');
  }
});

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
