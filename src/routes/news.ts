import { FastifyInstance } from 'fastify';
import { getNewsById, listNews } from '@/services/news';

export default async function newsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/news', {
    schema: {
      tags: ['News'],
      summary: 'List news',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          search: { type: 'string' },
          category: { type: 'string' },
          source: { type: 'string' },
          status: { type: 'string' },
          language: { type: 'string' },
          dateFrom: { type: 'string' },
          dateTo: { type: 'string' },
          sortBy: { type: 'string', enum: ['publishedAt', 'crawledAt', 'updatedAt'] },
          order: { type: 'string', enum: ['asc', 'desc'] }
        }
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            page: { type: 'integer' },
            limit: { type: 'integer' },
            total: { type: 'integer' },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  sourceId: { type: 'string' },
                  externalId: { type: 'string' },
                  title: { type: 'string' },
                  summary: { type: 'string', nullable: true },
                  url: { type: 'string' },
                  mobileUrl: { type: 'string', nullable: true },
                  publishedAt: { type: 'string', nullable: true },
                  crawledAt: { type: 'string' },
                  updatedAt: { type: 'string' },
                  category: { type: 'string', nullable: true },
                  tags: { type: 'string', nullable: true },
                  status: { type: 'string' },
                  language: { type: 'string' },
                }
              }
            }
          }
        }
      }
    }
  }, async (request: any) => {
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

  app.get(prefix + '/news/:id', {
    schema: {
      tags: ['News'],
      summary: 'Get news by id',
      params: {
        type: 'object',
        properties: { id: { type: 'string' } },
        required: ['id']
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            item: { type: 'object' }
          }
        },
        404: { type: 'object', properties: { success: { type: 'boolean' }, error: { type: 'string' } } }
      }
    }
  }, async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getNewsById(id);
    if (!res) {
      reply.code(404);
      return { success: false, error: 'Not Found' };
    }
    return res;
  });
}
