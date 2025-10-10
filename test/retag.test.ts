import { describe, it, expect, beforeAll } from 'vitest';
import { buildApp, resetDb } from './utils';
import { prisma } from '@/database';

describe('retag flow', () => {
  beforeAll(async () => {
    await resetDb();
    await prisma.source.create({ data: { id: 'src1', name: 'S1', type: 'RSS', config: '{}', enabled: true, interval: 10 } });
    await prisma.news.create({ data: { sourceId: 'src1', externalId: 'n1', title: 'Ethereum upgrades', summary: 'The merge', url: 'http://n1', language: 'en', category: 'tech' } });
    const tag = await prisma.tag.create({ data: { slug: 'eth', label: 'Ethereum' } });
    await prisma.tagRule.create({ data: { tagId: tag.id, pattern: 'Ethereum', field: 'title', priority: 10 } });
  });

  it('creates news_tag links and updates csv tags', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'POST', url: '/api/v1/tags:retag', payload: { days: 30, limit: 10 } });
    expect(res.statusCode).toBe(200);
    const out = res.json();
    expect(out.processed).toBeGreaterThan(0);

    const updated = await prisma.news.findMany({});
    expect(updated[0].tags?.includes('eth')).toBe(true);
  });
});
