import { FastifyInstance } from 'fastify';
import { deleteSetting, getSetting, listSettings, setSetting, setSettingsBulk } from '@/services/settings';

export default async function settingsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/settings', { schema: { summary: 'List all settings', response: { 200: { type: 'object' } } } }, async () => await listSettings());

  app.get(prefix + '/settings/:key', { schema: { summary: 'Get setting by key', params: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] }, response: { 200: { type: 'object' }, 404: { type: 'object' } } } }, async (request: any, reply) => {
    const { key } = request.params as { key: string };
    const res = await getSetting(key);
    if (!res) { reply.code(404); return { success: false, error: 'Not Found' }; }
    return res;
  });

  app.put(prefix + '/settings/:key', { schema: { summary: 'Set setting', params: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] }, body: { type: 'object', properties: { value: { type: 'string' } } }, response: { 200: { type: 'object' } } } }, async (request: any) => {
    const { key } = request.params as { key: string };
    const body = request.body as { value: string };
    return await setSetting(key, body?.value ?? '');
  });

  app.post(prefix + '/settings:bulk', { schema: { summary: 'Set multiple settings', body: { type: 'object', additionalProperties: { type: 'string' } }, response: { 200: { type: 'object' } } } }, async (request: any) => {
    const body = request.body as Record<string, string>;
    return await setSettingsBulk(body || {});
  });

  app.delete(prefix + '/settings/:key', { schema: { summary: 'Delete setting', params: { type: 'object', properties: { key: { type: 'string' } }, required: ['key'] }, response: { 200: { type: 'object' } } } }, async (request: any) => {
    const { key } = request.params as { key: string };
    return await deleteSetting(key);
  });
}
