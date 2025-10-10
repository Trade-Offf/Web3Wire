import { prisma } from '@/database';

export async function getStats() {
  const [newsCount, sourceCount, tagCount, recentNews] = await Promise.all([
    prisma.news.count(),
    prisma.source.count(),
    prisma.tag.count(),
    prisma.news.findMany({ orderBy: { publishedAt: 'desc' }, take: 5, select: { id: true, title: true, publishedAt: true } })
  ]);

  const byStatus = await prisma.news.groupBy({ by: ['status'], _count: { _all: true } }).catch(() => [] as any[]);
  const byLanguage = await prisma.news.groupBy({ by: ['language'], _count: { _all: true } }).catch(() => [] as any[]);

  return {
    success: true,
    totals: { news: newsCount, sources: sourceCount, tags: tagCount },
    newsByStatus: byStatus,
    newsByLanguage: byLanguage,
    recentNews,
  };
}
