import { FastifyInstance } from 'fastify';
import { getStats } from '@/services/stats';
import { cleanupOldNews } from '@/services/cleanup';

export default async function statsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';
  app.get(prefix + '/stats', async () => await getStats());
  app.post(prefix + '/maintenance/cleanup', { schema: { body: { type: 'object', properties: { days: { type: 'integer', minimum: 1, maximum: 365 }, batchSize: { type: 'integer' } } } } }, async (request: any) => {
    const days = Number((request.body && request.body.days) || 30);
    return await cleanupOldNews(Math.max(1, Math.min(365, days)));
  });
}
