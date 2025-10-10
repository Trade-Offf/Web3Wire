import { FastifyInstance } from 'fastify';
import { createSource, deleteSource, getSourceById, listSources, syncSources, updateSource } from '@/services/sources';

export default async function sourcesRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/sources', async (request: any) => {
    const q = request.query || {};
    return await listSources({
      page: q.page ? Number(q.page) : undefined,
      limit: q.limit ? Number(q.limit) : undefined,
      search: q.search,
      type: q.type,
      enabled: q.enabled,
    });
  });

  app.get(prefix + '/sources/:id', async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getSourceById(id);
    if (!res) {
      reply.code(404);
      return { success: false, error: 'Not Found' };
    }
    return res;
  });

  app.post(prefix + '/sources', async (request: any) => {
    const body = request.body as any;
    const res = await createSource(body);
    return { success: true, item: res };
  });

  app.put(prefix + '/sources/:id', async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    const res = await updateSource(id, body);
    return { success: true, item: res };
  });

  app.delete(prefix + '/sources/:id', async (request: any) => {
    const { id } = request.params as { id: string };
    await deleteSource(id);
    return { success: true };
  });

  app.post(prefix + '/sources:sync', async (request: any) => {
    const body = request.body as any[];
    const res = await syncSources(body || []);
    return res;
  });
}
