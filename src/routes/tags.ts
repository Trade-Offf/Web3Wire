import { FastifyInstance } from 'fastify';
import { createTag, createTagRule, deleteTag, deleteTagRule, getTag, listTagRules, listTags, retagNews, updateTag, updateTagRule, listTagSources, setTagSources } from '@/services/tags';

export default async function tagsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/tags', {
    schema: {
      tags: ['Tags'],
      summary: 'List tags',
      querystring: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, search: { type: 'string' } } },
      response: { 200: { type: 'object', additionalProperties: true } }
    }
  }, async (request: any) => {
    const q = request.query || {};
    return await listTags({ page: q.page ? Number(q.page) : undefined, limit: q.limit ? Number(q.limit) : undefined, search: q.search });
  });

  app.get(prefix + '/tags/:id', { schema: { tags: ['Tags'], summary: 'Get tag by id', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, response: { 200: { type: 'object', additionalProperties: true }, 404: { type: 'object', additionalProperties: true } } } }, async (request: any, reply) => {
    const { id } = request.params as { id: string };
    const res = await getTag(id);
    if (!res) { reply.code(404); return { success: false, error: 'Not Found' }; }
    return res;
  });

  app.post(prefix + '/tags', { schema: { tags: ['Tags'], summary: 'Create tag', body: { type: 'object', required: ['slug','label'], properties: { slug: { type: 'string' }, label: { type: 'string' }, region: { type: 'string' } } }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const body = request.body as any;
    return await createTag(body);
  });

  app.put(prefix + '/tags/:id', { schema: { tags: ['Tags'], summary: 'Update tag', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, body: { type: 'object' }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    return await updateTag(id, body);
  });

  app.delete(prefix + '/tags/:id', { schema: { tags: ['Tags'], summary: 'Delete tag', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    return await deleteTag(id);
  });

  // Rules
  app.get(prefix + '/tags/:id/rules', { schema: { tags: ['Tags'], summary: 'List rules for tag', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    return await listTagRules(id);
  });

  app.post(prefix + '/tags/:id/rules', { schema: { tags: ['Tags'], summary: 'Create rule for tag', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, body: { type: 'object', required: ['pattern'], properties: { pattern: { type: 'string' }, field: { type: 'string' }, priority: { type: 'integer' } } }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    return await createTagRule(id, body);
  });

  app.put(prefix + '/tag-rules/:ruleId', { schema: { tags: ['Tags'], summary: 'Update tag rule', params: { type: 'object', properties: { ruleId: { type: 'string' } }, required: ['ruleId'] }, body: { type: 'object' }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { ruleId } = request.params as { ruleId: string };
    const body = request.body as any;
    return await updateTagRule(ruleId, body);
  });

  app.delete(prefix + '/tag-rules/:ruleId', { schema: { tags: ['Tags'], summary: 'Delete tag rule', params: { type: 'object', properties: { ruleId: { type: 'string' } }, required: ['ruleId'] }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { ruleId } = request.params as { ruleId: string };
    return await deleteTagRule(ruleId);
  });

  // Retag recent news
  app.post(prefix + '/tags:retag', { schema: { tags: ['Tags'], summary: 'Retag recent news', body: { type: 'object', properties: { days: { type: 'integer' }, limit: { type: 'integer' } } }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const body = request.body as any;
    return await retagNews({ days: body?.days, limit: body?.limit });
  });

  // Tag <-> Source bindings
  app.get(prefix + '/tags/:id/sources', { schema: { tags: ['Tags'], summary: 'List sources bound to tag', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    return await listTagSources(id);
  });

  app.put(prefix + '/tags/:id/sources', { schema: { tags: ['Tags'], summary: 'Replace tag sources', params: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] }, body: { type: 'object', properties: { sourceIds: { type: 'array', items: { type: 'string' } } }, required: ['sourceIds'] }, response: { 200: { type: 'object', additionalProperties: true } } } }, async (request: any) => {
    const { id } = request.params as { id: string };
    const body = request.body as any;
    const list = Array.isArray(body?.sourceIds) ? body.sourceIds : [];
    return await setTagSources(id, list);
  });
}
