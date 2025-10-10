import { FastifyInstance } from 'fastify';
import { getNewsById, listNews } from '@/services/news';

export default async function newsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/news', async (request: any) => {
    const q = request.query || {};
    return await listNews({
      page: q.page ? Number(q.page) : undefined,
      limit: q.limit ? Number(q.limit) : undefined,
      search: q.search,
      category: q.category,
      sourceId: q.source,
      status: q.status,
      language: q.language,
      dateFrom: q.dateFrom,
      dateTo: q.dateTo,
      sortBy: q.sortBy,
      order: q.order,
    });
  });

  app.get(prefix + '/news/:id', async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getNewsById(id);
    if (!res) {
      reply.code(404);
      return { success: false, error: 'Not Found' };
    }
    return res;
  });
}
