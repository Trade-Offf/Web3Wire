import { prisma } from '@/database';

export async function getStats() {
  try {
    const [newsCount, sourceCount, tagCount, recentNews] = await Promise.all([
      prisma.news.count(),
      prisma.source.count(),
      prisma.tag.count(),
      prisma.news.findMany({ orderBy: { publishedAt: 'desc' }, take: 5, select: { id: true, title: true, publishedAt: true } })
    ]);

    const byStatus = await prisma.news.groupBy({ by: ['status'], _count: { _all: true } }).catch(() => [] as any[]);
    const byLanguage = await prisma.news.groupBy({ by: ['language'], _count: { _all: true } }).catch(() => [] as any[]);

    // By source (top 10)
    const groupedBySource = await prisma.news
      .groupBy({ by: ['sourceId'], _count: { _all: true } })
      .catch(() => [] as any[]);
    const topSourceGroups = groupedBySource
      .map((g: any) => ({ sourceId: String(g.sourceId), count: Number(g._count?._all ?? g._count ?? 0) }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    const sourceIds = topSourceGroups.map((x) => x.sourceId);
    const sourceRows = sourceIds.length
      ? await prisma.source.findMany({ where: { id: { in: sourceIds } }, select: { id: true, name: true } })
      : [];
    const idToName = new Map(sourceRows.map((s) => [s.id, s.name] as const));
    const newsBySource = topSourceGroups.map((x) => ({ id: x.sourceId, name: idToName.get(x.sourceId) || x.sourceId, count: x.count }));

    // Recent crawl activity (last 10)
    const recentActivity = await prisma.crawlLog
      .findMany({ orderBy: { startedAt: 'desc' }, take: 10, include: { source: { select: { id: true, name: true } } } })
      .catch(() => [] as any[]);
    const activity = recentActivity.map((r: any) => ({
      sourceId: r.sourceId,
      sourceName: r.source?.name || r.sourceId,
      status: r.status,
      itemsFound: r.itemsFound,
      itemsSaved: r.itemsSaved,
      itemsUpdated: r.itemsUpdated ?? 0,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      duration: r.duration,
    }));

    return {
      success: true,
      totals: { news: newsCount, sources: sourceCount, tags: tagCount },
      newsByStatus: byStatus,
      newsByLanguage: byLanguage,
      newsBySource,
      recentNews,
      recentActivity: activity,
    };
  } catch {
    return {
      success: true,
      totals: { news: 0, sources: 0, tags: 0 },
      newsByStatus: [],
      newsByLanguage: [],
      newsBySource: [],
      recentNews: [],
      recentActivity: [],
    };
  }
}
