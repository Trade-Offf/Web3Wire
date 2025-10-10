import { FastifyInstance } from 'fastify';
import { getStats } from '@/services/stats';

export default async function statsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';
  app.get(prefix + '/stats', { schema: { summary: 'Get system statistics', response: { 200: { type: 'object' } } } }, async () => await getStats());
}
