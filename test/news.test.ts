import { describe, it, expect, beforeAll } from 'vitest';
import { buildApp, resetDb } from './utils';
import { prisma } from '@/database';

describe('news filters', () => {
  beforeAll(async () => {
    await resetDb();
    await prisma.source.upsert({ where: { id: 'src1' }, update: {}, create: { id: 'src1', name: 'S1', type: 'RSS', config: '{}', enabled: true, interval: 10 } });
    await prisma.news.createMany({ data: [
      { sourceId: 'src1', externalId: 'a', title: 'Hello Web3', summary: 'crypto', url: 'http://a', language: 'en', category: 'tech' },
      { sourceId: 'src1', externalId: 'b', title: '你好 区块链', summary: 'web3', url: 'http://b', language: 'zh', category: 'finance' },
    ] });
  });

  it('supports search, category, language filters', async () => {
    const app = await buildApp();
    const res1 = await app.inject({ method: 'GET', url: '/api/v1/news?search=web3' });
    expect(res1.statusCode).toBe(200);
    const body1 = res1.json();
    expect(body1.items.length).toBeGreaterThan(0);

    const res2 = await app.inject({ method: 'GET', url: '/api/v1/news?category=tech' });
    const body2 = res2.json();
    expect(body2.items.every((n: any) => n.category === 'tech')).toBe(true);

    const res3 = await app.inject({ method: 'GET', url: '/api/v1/news?language=zh' });
    const body3 = res3.json();
    expect(body3.items.every((n: any) => n.language === 'zh')).toBe(true);
  });
});
