import { FastifyInstance } from 'fastify';
import { createTag, createTagRule, deleteTag, deleteTagRule, getTag, listTagRules, listTags, retagNews, updateTag, updateTagRule } from '@/services/tags';

export default async function tagsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/tags', async (request: any) => {
    const q = request.query || {};
    return await listTags({ page: q.page ? Number(q.page) : undefined, limit: q.limit ? Number(q.limit) : undefined, search: q.search });
  });

  app.get(prefix + '/tags/:id', async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getTag(id);
    if (!res) { reply.code(404); return { success: false, error: 'Not Found' }; }
    return res;
  });

  app.post(prefix + '/tags', async (request: any) => {
    const body = request.body as any;
    return await createTag(body);
  });

  app.put(prefix + '/tags/:id', async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    return await updateTag(id, body);
  });

  app.delete(prefix + '/tags/:id', async (request: any) => {
    const { id } = request.params as { id: string };
    return await deleteTag(id);
  });

  // Rules
  app.get(prefix + '/tags/:id/rules', async (request: any) => {
    const { id } = request.params as { id: string };
    return await listTagRules(id);
  });

  app.post(prefix + '/tags/:id/rules', async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    return await createTagRule(id, body);
  });

  app.put(prefix + '/tag-rules/:ruleId', async (request: any) => {
    const { ruleId } = request.params as { ruleId: string };
    const body = request.body as any;
    return await updateTagRule(ruleId, body);
  });

  app.delete(prefix + '/tag-rules/:ruleId', async (request: any) => {
    const { ruleId } = request.params as { ruleId: string };
    return await deleteTagRule(ruleId);
  });

  // Retag recent news
  app.post(prefix + '/tags:retag', async (request: any) => {
    const body = request.body as any;
    return await retagNews({ days: body?.days, limit: body?.limit });
  });
}
