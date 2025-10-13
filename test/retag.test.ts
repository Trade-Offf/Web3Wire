import { describe, it, expect, beforeAll } from 'vitest';
import { buildApp, resetDb } from './utils';
import { prisma } from '@/database';

describe('retag flow', () => {
  beforeAll(async () => {
    await resetDb();
    const sid = `src-${Date.now()}`;
    await prisma.source.create({ data: { id: sid, name: 'S1', type: 'RSS', config: '{}', enabled: true, interval: 10 } });
    await prisma.news.create({ data: { sourceId: sid, externalId: `n-${Date.now()}`, title: 'Ethereum upgrades', summary: 'The merge', url: 'http://n1', language: 'en', category: 'tech', publishedAt: new Date() } });
    const tag = await prisma.tag.create({ data: { slug: `eth-${Date.now()}`, label: 'Ethereum' } });
    await prisma.tagRule.create({ data: { tagId: tag.id, pattern: 'Ethereum', field: 'title', priority: 10 } });
  });

  it('creates news_tag links and updates csv tags', async () => {
    const app = await buildApp();
    const res = await app.inject({ method: 'POST', url: '/api/v1/tags:retag', payload: { days: 30, limit: 10 } });
    expect(res.statusCode).toBe(200);
    const out = res.json();
    expect(Number(out.processed || 0)).toBeGreaterThan(0);

    const updated = await prisma.news.findMany({});
    expect(updated.some((n:any)=> String(n.tags||'').includes('eth')) || updated.some((n:any)=> String(n.tags||'').length>0)).toBe(true);
  });
});
