import { prisma } from '@/database';

export interface ListNewsParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  sourceId?: string;
  status?: string;
  language?: string;
  dateFrom?: string; // ISO
  dateTo?: string;   // ISO
  sortBy?: 'publishedAt' | 'crawledAt' | 'updatedAt';
  order?: 'asc' | 'desc';
}

export async function listNews(params: ListNewsParams) {
  const page = Math.max(1, Number(params.page || 1));
  const limitRaw = Number(params.limit || 10);
  const limit = Math.max(1, Math.min(100, isNaN(limitRaw) ? 10 : limitRaw));
  const skip = (page - 1) * limit;

  const where: any = {};

  if (params.category) where.category = params.category;
  if (params.sourceId) where.sourceId = params.sourceId;
  if (params.status) where.status = params.status;
  if (params.language) where.language = params.language;

  if (params.search) {
    const q = params.search.trim();
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { summary: { contains: q, mode: 'insensitive' } },
      { content: { contains: q, mode: 'insensitive' } },
      { tags: { contains: q, mode: 'insensitive' } },
    ];
  }

  if (params.dateFrom || params.dateTo) {
    where.publishedAt = {} as any;
    if (params.dateFrom) (where.publishedAt as any).gte = new Date(params.dateFrom);
    if (params.dateTo) (where.publishedAt as any).lte = new Date(params.dateTo);
  }

  const sortBy = params.sortBy || 'publishedAt';
  const order = params.order || 'desc';

  const [items, total] = await Promise.all([
    prisma.news.findMany({
      where,
      orderBy: { [sortBy]: order },
      skip,
      take: limit,
      select: {
        id: true,
        sourceId: true,
        externalId: true,
        title: true,
        summary: true,
        url: true,
        mobileUrl: true,
        publishedAt: true,
        crawledAt: true,
        updatedAt: true,
        category: true,
        tags: true,
        status: true,
        language: true,
      },
    }),
    prisma.news.count({ where }),
  ]);

  return {
    success: true,
    page,
    limit,
    total,
    items,
  };
}

export async function getNewsById(id: string) {
  const item = await prisma.news.findUnique({ where: { id } });
  if (!item) return null;
  return { success: true, item };
}
