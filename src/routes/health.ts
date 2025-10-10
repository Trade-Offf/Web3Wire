import { FastifyInstance } from 'fastify';
import { checkDb } from '@/database';
import { pingRedis } from '@/services/redis';

export default async function healthRoutes(app: FastifyInstance) {
  app.get('/health', async () => ({ ok: true }));

  app.get('/health/detailed', async () => {
    const [dbOk, redisOk] = await Promise.all([checkDb(), pingRedis()]);
    return {
      ok: dbOk && redisOk,
      db: dbOk,
      redis: redisOk,
      time: new Date().toISOString(),
      uptimeSec: Math.floor(process.uptime()),
    };
  });
}
