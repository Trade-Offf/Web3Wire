import { FastifyInstance } from 'fastify';
import { createSource, deleteSource, getSourceById, listSources, syncSources, updateSource } from '@/services/sources';

export default async function sourcesRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/sources', {
    schema: {
      tags: ['Sources'],
      summary: 'List sources',
      querystring: {
        type: 'object',
        properties: {
          page: { type: 'integer', minimum: 1 },
          limit: { type: 'integer', minimum: 1, maximum: 100 },
          search: { type: 'string' },
          type: { type: 'string', enum: ['RSS', 'API', 'HTML'] },
          enabled: { type: 'string' }
        }
      }
    }
  }, async (request: any) => {
    const q = request.query || {};
    return await listSources({
      page: q.page ? Number(q.page) : undefined,
      limit: q.limit ? Number(q.limit) : undefined,
      search: q.search,
      type: q.type,
      enabled: q.enabled,
    });
  });

  app.get(prefix + '/sources/:id', {
    schema: {
      tags: ['Sources'],
      summary: 'Get source by id',
      params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
    }
  }, async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getSourceById(id);
    if (!res) {
      reply.code(404);
      return { success: false, error: 'Not Found' };
    }
    return res;
  });

  app.post(prefix + '/sources', {
    schema: {
      tags: ['Sources'],
      summary: 'Create source',
      body: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          type: { type: 'string', enum: ['RSS', 'API', 'HTML'] },
          config: { type: 'object' },
          interval: { type: 'integer' },
          enabled: { type: 'boolean' }
        },
        required: ['id', 'name', 'type']
      }
    }
  }, async (request: any) => {
    const body = request.body as any;
    const res = await createSource(body);
    return res;
  });

  app.put(prefix + '/sources/:id', {
    schema: {
      tags: ['Sources'],
      summary: 'Update source',
      params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
      body: { type: 'object' }
    }
  }, async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    const res = await updateSource(id, body);
    return res;
  });

  app.delete(prefix + '/sources/:id', {
    schema: {
      tags: ['Sources'],
      summary: 'Delete source',
      params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
      // Accept optional/empty bodies from some fetch implementations to avoid 400
      body: { anyOf: [ { type: 'object' }, { type: 'null' } ] }
    }
  }, async (request: any) => {
    const { id } = request.params as { id: string };
    await deleteSource(id);
    return { success: true };
  });

  app.post(prefix + '/sources:sync', {
    schema: {
      tags: ['Sources'],
      summary: 'Sync sources via upsert list',
      body: { type: 'array', items: { type: 'object' } }
    }
  }, async (request: any) => {
    const body = request.body as any[];
    const res = await syncSources(body || []);
    return res;
  });

  app.post(prefix + '/sources/:id/crawl', {
    schema: {
      tags: ['Sources'],
      summary: 'Trigger crawl for a single source',
      params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }
    }
  }, async (request: any, reply) => {
    const { id } = request.params as { id: string };
    try {
      const { crawlSource } = await import('@/crawler');
      const res = await crawlSource(id);
      return res;
    } catch (e: any) {
      reply.code(500);
      return { success: false, error: e?.message || 'crawl_failed' };
    }
  });

  // Backward compatibility for prebuilt manager calling POST /sources/:id:crawl
  app.post(prefix + '/sources/:id', {
    schema: { tags: ['Sources'], summary: 'Legacy crawl endpoint', params: { type: 'object', properties: { id: { type: 'string' } } } }
  }, async (request: any, reply) => {
    const rawId = (request.params as any).id || '';
    if (typeof rawId === 'string' && rawId.includes(':crawl')) {
      const id = rawId.split(':')[0];
      try {
        const { crawlSource } = await import('@/crawler');
        const res = await crawlSource(id);
        return res;
      } catch (e: any) {
        reply.code(500);
        return { success: false, error: e?.message || 'crawl_failed' };
      }
    }
    reply.code(404);
    return { ok: false, error: 'Not Found' } as any;
  });
}
