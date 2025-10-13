import { prisma } from '@/database';

export type CrawlerResult = {
  externalId: string;
  title: string;
  url: string;
  summary?: string;
  content?: string;
  publishedAt?: Date | null;
  mobileUrl?: string | null;
  category?: string | null;
  tags?: string | null;
  language?: string | null;
  metadata?: any;
};

export interface CrawlContext {
  sourceId: string;
  config: any; // Raw source.config (parsed)
}

export abstract class BaseAdapter {
  abstract type(): string;
  abstract fetch(ctx: CrawlContext): Promise<CrawlerResult[]>;
}

export async function saveResults(sourceId: string, items: CrawlerResult[]) {
  let saved = 0;
  let updated = 0;
  for (const it of items) {
    const existing = await prisma.news.findUnique({ where: { sourceId_externalId: { sourceId, externalId: it.externalId } as any } });
    const res = await prisma.news.upsert({
      where: { sourceId_externalId: { sourceId, externalId: it.externalId } as any },
      update: {
        title: it.title,
        url: it.url,
        summary: it.summary,
        content: it.content,
        publishedAt: it.publishedAt ?? undefined,
        mobileUrl: it.mobileUrl ?? undefined,
        category: it.category ?? undefined,
        tags: it.tags ?? undefined,
        language: it.language ?? undefined,
        metadata: it.metadata ? JSON.stringify(it.metadata) : undefined,
      },
      create: {
        sourceId,
        externalId: it.externalId,
        title: it.title,
        url: it.url,
        summary: it.summary,
        content: it.content,
        publishedAt: it.publishedAt ?? undefined,
        mobileUrl: it.mobileUrl ?? undefined,
        category: it.category ?? undefined,
        tags: it.tags ?? undefined,
        language: it.language ?? 'en',
        metadata: it.metadata ? JSON.stringify(it.metadata) : undefined,
      },
    });
    if (existing) updated++; else saved++;
  }
  return { saved, updated, total: items.length };
}
