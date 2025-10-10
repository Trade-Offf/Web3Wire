import { FastifyInstance } from 'fastify';
import { getStats } from '@/services/stats';

export default async function statsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';
  app.get(prefix + '/stats', async () => await getStats());
}
