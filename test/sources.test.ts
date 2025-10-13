import { describe, it, expect, beforeAll } from 'vitest';
import { buildApp, resetDb } from './utils';

describe('sources CRUD', () => {
  beforeAll(async () => {
    await resetDb();
  });

  it('should create, list, get, update, and delete a source', async () => {
    const app = await buildApp();
    const uid = `test-src-${Date.now()}`;
    const source = { id: uid, name: 'Test Source', type: 'RSS', config: { url: 'https://example.com/rss.xml' }, enabled: true, interval: 10 };

    // create
    const createRes = await app.inject({ method: 'POST', url: '/api/v1/sources', payload: source });
    expect(createRes.statusCode).toBe(200);

    // list
    const listRes = await app.inject({ method: 'GET', url: '/api/v1/sources?limit=5' });
    expect(listRes.statusCode).toBe(200);
    const list = listRes.json();
    expect(Number(list.total || 0)).toBeGreaterThanOrEqual(1);

    // get
    const getRes = await app.inject({ method: 'GET', url: `/api/v1/sources/${uid}` });
    expect(getRes.statusCode).toBe(200);

    // update
    const updRes = await app.inject({ method: 'PUT', url: `/api/v1/sources/${uid}`, payload: { name: 'Updated' } });
    expect(updRes.statusCode).toBe(200);

    // delete
    const delRes = await app.inject({ method: 'DELETE', url: `/api/v1/sources/${uid}` });
    expect(delRes.statusCode).toBe(200);
  });
});
