import { FastifyInstance } from 'fastify';
import { deleteSetting, getSetting, listSettings, setSetting, setSettingsBulk } from '@/services/settings';

export default async function settingsRoutes(app: FastifyInstance, opts: { prefix?: string } = {}) {
  const prefix = opts.prefix || process.env.API_PREFIX || '/api/v1';

  app.get(prefix + '/settings', async () => await listSettings());

  app.get(prefix + '/settings/:key', async (request: any, reply) => {
    const { key } = request.params as { key: string };
    const res = await getSetting(key);
    if (!res) { reply.code(404); return { success: false, error: 'Not Found' }; }
    return res;
  });

  app.put(prefix + '/settings/:key', async (request: any) => {
    const { key } = request.params as { key: string };
    const body = request.body as { value: string };
    return await setSetting(key, body?.value ?? '');
  });

  app.post(prefix + '/settings:bulk', async (request: any) => {
    const body = request.body as Record<string, string>;
    return await setSettingsBulk(body || {});
  });

  app.delete(prefix + '/settings/:key', async (request: any) => {
    const { key } = request.params as { key: string };
    return await deleteSetting(key);
  });
}
