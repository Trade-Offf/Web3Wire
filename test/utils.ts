import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import newsRoutes from '@/routes/news';
import sourcesRoutes from '@/routes/sources';
import tagsRoutes from '@/routes/tags';
import statsRoutes from '@/routes/stats';
import settingsRoutes from '@/routes/settings';
import { prisma } from '@/database';

export async function buildApp() {
  const app = Fastify();
  await app.register(cors, { origin: true, credentials: true });
  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  await app.register(newsRoutes);
  await app.register(sourcesRoutes);
  await app.register(tagsRoutes);
  await app.register(statsRoutes);
  await app.register(settingsRoutes);
  return app;
}

export async function resetDb() {
  await prisma.newsTag.deleteMany();
  await prisma.sourceTag.deleteMany();
  await prisma.tagRule.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.news.deleteMany();
  await prisma.crawlLog.deleteMany();
  await prisma.source.deleteMany();
}
