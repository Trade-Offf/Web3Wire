import 'dotenv/config';
// Polyfill for Node < 20: provide global File to satisfy undici/ofetch in dev
if (typeof (globalThis as any).File === 'undefined') {
  try {
    class _File extends (globalThis as any).Blob {
      name: string;
      lastModified: number;
      constructor(chunks: any[] = [], filename: string = '', options: any = {}) {
        super(chunks as any, options);
        this.name = filename;
        this.lastModified = options?.lastModified ?? Date.now();
      }
    }
    (globalThis as any).File = _File as any;
  } catch {
    (globalThis as any).File = class {} as any;
  }
}
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { registerSchemas } from '@/schemas';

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
import { readFile, stat } from 'fs/promises';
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

// Register reusable schemas for Swagger/OpenAPI
await registerSchemas(app);

// Optional Basic Auth for manager UI and write APIs
const BASIC_AUTH_ENABLED = String(process.env.MANAGER_BASIC_AUTH || '').toLowerCase() === '1';
const BASIC_USER = process.env.MANAGER_USER || 'admin';
const BASIC_PASS = process.env.MANAGER_PASS || 'admin';

app.addHook('onRequest', async (request, reply) => {
  if (!BASIC_AUTH_ENABLED) return;
  const url = String(request.url || '');
  const method = String(request.method || 'GET').toUpperCase();
  const protect = url.startsWith('/manager') || (url.startsWith('/api/') && method !== 'GET');
  if (!protect) return;
  const auth = request.headers['authorization'];
  if (!auth || !auth.startsWith('Basic ')) {
    reply.header('WWW-Authenticate', 'Basic realm="Web3Wire Manager"');
    reply.code(401).send('Unauthorized');
    return;
  }
  try {
    const raw = Buffer.from(auth.slice(6), 'base64').toString('utf8');
    const sep = raw.indexOf(':');
    const user = sep >= 0 ? raw.slice(0, sep) : '';
    const pass = sep >= 0 ? raw.slice(sep + 1) : '';
    if (user !== BASIC_USER || pass !== BASIC_PASS) {
      reply.header('WWW-Authenticate', 'Basic realm="Web3Wire Manager"');
      reply.code(401).send('Unauthorized');
      return;
    }
  } catch {
    reply.header('WWW-Authenticate', 'Basic realm="Web3Wire Manager"');
    reply.code(401).send('Unauthorized');
    return;
  }
});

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

// Manager UI routes (supports Next.js static export placed in public/manager)
const managerRoot = path.resolve(process.cwd(), 'public/manager');

app.get('/manager', async (_req, reply) => {
  try {
    const filePath = path.resolve(managerRoot, 'index.html');
    const html = await readFile(filePath, 'utf8');
    reply.type('text/html; charset=utf-8').send(html);
  } catch {
    reply.code(404).type('text/plain').send('Manager UI not found');
  }
});

// Explicitly handle trailing slash '/manager/'
app.get('/manager/', async (_req, reply) => {
  try {
    const filePath = path.resolve(managerRoot, 'index.html');
    const html = await readFile(filePath, 'utf8');
    reply.type('text/html; charset=utf-8').send(html);
  } catch {
    reply.code(404).type('text/plain').send('Manager UI not found');
  }
});

// Serve Next.js assets under /manager/_next/* and any other static files under /manager/*
async function serveManagerFile(urlPath: string, reply: any) {
  const pathNoQuery = (urlPath.split('?')[0] || urlPath);
  const pathname = (pathNoQuery.split('#')[0] || pathNoQuery);
  const rel = pathname.replace(/^\/manager\//, '');
  // Only strip path traversal sequences like "..", do NOT remove dots from filenames/extensions
  const safeRel = rel.replace(/\.{2,}/g, '');
  // Normalize duplicated segment like 'manager/...' when page uses relative links
  let normalizedRel = safeRel;
  while (normalizedRel.startsWith('manager/')) {
    normalizedRel = normalizedRel.slice('manager/'.length);
  }
  const absPath = path.resolve(managerRoot, normalizedRel);
  if (!absPath.startsWith(managerRoot)) {
    reply.code(403).type('text/plain').send('Forbidden');
    return;
  }
  try {
    const st = await stat(absPath);
    if (st.isDirectory()) {
      const idx = path.resolve(absPath, 'index.html');
      const buf = await readFile(idx);
      reply.type('text/html; charset=utf-8').send(buf);
      return;
    }
    const buf = await readFile(absPath);
    const ext = path.extname(absPath).toLowerCase();
    const mime = ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : ext === '.html' ? 'text/html' : ext === '.svg' ? 'image/svg+xml' : ext === '.png' ? 'image/png' : ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : ext === '.gif' ? 'image/gif' : ext === '.ico' ? 'image/x-icon' : ext === '.txt' ? 'text/plain' : 'application/octet-stream';
    reply.header('content-length', st.size).type(`${mime}; charset=utf-8`).send(buf);
  } catch {
    // If request has a file extension (e.g. .css/.js), return 404 instead of SPA fallback to avoid wrong MIME
    const ext = path.extname(pathname).toLowerCase();
    if (ext) {
      reply.code(404).type('text/plain').send('Not found');
      return;
    }
    // Fallback to nested index.html for SPA routes without extension
    try {
      const tryNested = path.resolve(managerRoot, normalizedRel.replace(/\/?$/, '/') + 'index.html');
      const idx = await readFile(tryNested);
      reply.type('text/html; charset=utf-8').send(idx);
    } catch {
      try {
        const rootIdx = await readFile(path.resolve(managerRoot, 'index.html'));
        reply.type('text/html; charset=utf-8').send(rootIdx);
      } catch {
        reply.code(404).type('text/plain').send('Not found');
      }
    }
  }
}

// Serve Next.js runtime assets and other static files
app.get('/_next/*', async (request: any, reply: any) => {
  // Map /_next/* to public/manager/_next/*
  const urlPath = String(request.url || '');
  const pathNoQuery = (urlPath.split('?')[0] || urlPath);
  const pathname = (pathNoQuery.split('#')[0] || pathNoQuery);
  const rel = pathname.replace(/^\/_next\//, '_next/');
  const abs = path.resolve(managerRoot, rel);
  try {
    const st = await stat(abs);
    const buf = await readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    const mime = ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : 'application/octet-stream';
    reply.header('content-length', st.size).type(`${mime}; charset=utf-8`).send(buf);
  } catch {
    reply.code(404).type('text/plain').send('Not found');
  }
});

app.get('/manager/_next/*', async (request: any, reply: any) => {
  const urlPath = String(request.url || '');
  const pathNoQuery = (urlPath.split('?')[0] || urlPath);
  const pathname = (pathNoQuery.split('#')[0] || pathNoQuery);
  const rel = pathname.replace(/^\/manager\//, ''); // _next/static/...
  const abs = path.resolve(managerRoot, rel);
  try {
    const st = await stat(abs);
    const buf = await readFile(abs);
    const ext = path.extname(abs).toLowerCase();
    const mime = ext === '.css' ? 'text/css' : ext === '.js' ? 'text/javascript' : 'application/octet-stream';
    reply.header('content-length', st.size).type(`${mime}; charset=utf-8`).send(buf);
  } catch {
    reply.code(404).type('text/plain').send('Not found');
  }
});

// Temporary compatibility: rewrite duplicated prefix /manager/manager/* to /manager/*
app.get('/manager/manager/*', async (request: any, reply: any) => {
  const url = String(request.url || '');
  const rewritten = url.replace(/^\/manager\/manager\//, '/manager/');
  await serveManagerFile(rewritten, reply);
});

app.get('/manager/*', async (request: any, reply: any) => {
  await serveManagerFile(String(request.url || ''), reply);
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
