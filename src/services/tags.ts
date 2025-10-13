import { prisma } from '@/database';

export interface ListTagsParams {
  page?: number;
  limit?: number;
  search?: string; // slug/label/region contains
}

export async function listTags(params: ListTagsParams) {
  const page = Math.max(1, Number(params.page || 1));
  const limitRaw = Number(params.limit || 20);
  const limit = Math.max(1, Math.min(100, isNaN(limitRaw) ? 20 : limitRaw));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { slug: { contains: q, mode: 'insensitive' } },
      { label: { contains: q, mode: 'insensitive' } },
      { region: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.tag.findMany({ where, skip, take: limit, orderBy: { updatedAt: 'desc' } }),
    prisma.tag.count({ where }),
  ]);

  return { success: true, page, limit, total, items };
}

export async function getTag(id: string) {
  const item = await prisma.tag.findUnique({ where: { id } });
  if (!item) return null;
  return { success: true, item };
}

export async function createTag(payload: { slug: string; label: string; region?: string }) {
  const slug = String(payload.slug || '').trim();
  try {
    const exists = slug ? await prisma.tag.findUnique({ where: { slug } }) : null;
    if (exists) {
      return { success: false, error: 'Conflict', message: 'Tag slug already exists' } as any;
    }
    const now = new Date();
    const item = await prisma.tag.create({ data: { slug, label: payload.label, region: payload.region, createdAt: now, updatedAt: now } });
    return { success: true, item };
  } catch (e: any) {
    if (e?.code === 'P2002') {
      return { success: false, error: 'Conflict', message: 'Tag slug already exists' } as any;
    }
    return { success: false, error: 'Internal Error', message: e?.message || 'create_failed' } as any;
  }
}

export async function updateTag(id: string, payload: Partial<{ slug: string; label: string; region?: string }>) {
  const data: any = { ...payload, updatedAt: new Date() };
  const item = await prisma.tag.update({ where: { id }, data });
  return { success: true, item };
}

export async function deleteTag(id: string) {
  await prisma.tag.delete({ where: { id } });
  return { success: true };
}

// Tag Rules
export async function listTagRules(tagId: string) {
  const rules = await prisma.tagRule.findMany({ where: { tagId }, orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }] });
  return { success: true, items: rules };
}

export async function createTagRule(tagId: string, payload: { pattern: string; field?: string; priority?: number }) {
  const item = await prisma.tagRule.create({ data: { tagId, pattern: payload.pattern, field: payload.field || 'title+summary+content', priority: payload.priority ?? 0 } });
  return { success: true, item };
}

export async function updateTagRule(ruleId: string, payload: Partial<{ pattern: string; field: string; priority: number }>) {
  const item = await prisma.tagRule.update({ where: { id: ruleId }, data: payload });
  return { success: true, item };
}

export async function deleteTagRule(ruleId: string) {
  await prisma.tagRule.delete({ where: { id: ruleId } });
  return { success: true };
}

// ===== Tag <-> Source bindings =====
export async function listTagSources(tagId: string) {
  const links = await prisma.sourceTag.findMany({
    where: { tagId },
    include: { source: true },
    orderBy: { createdAt: 'desc' },
  });
  const items = links.map((l: any) => ({ id: l.sourceId, name: l.source?.name, type: l.source?.type }));
  return { success: true, items };
}

export async function setTagSources(tagId: string, sourceIds: string[]) {
  const list = Array.isArray(sourceIds) ? sourceIds.filter(Boolean) : [];
  await prisma.$transaction([
    prisma.sourceTag.deleteMany({ where: { tagId } }),
    ...list.map((sid) => prisma.sourceTag.create({ data: { tagId, sourceId: sid } })),
  ]);
  return { success: true, tagId, sourceCount: list.length };
}

// Retagging logic: simple substring match (case-insensitive)
function includesInsensitive(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

function buildText(fields: string, news: any): string {
  const want = new Set((fields || 'title+summary+content').split('+'));
  const parts: string[] = [];
  if (want.has('title') && news.title) parts.push(String(news.title));
  if (want.has('summary') && news.summary) parts.push(String(news.summary));
  if (want.has('content') && news.content) parts.push(String(news.content));
  if (want.has('combined')) parts.push([news.title, news.summary, news.content].filter(Boolean).join(' '));
  return parts.join('\n');
}

export async function retagNews(params: { days?: number; limit?: number }) {
  const days = params.days ?? 3;
  const limit = Math.max(1, Math.min(2000, params.limit ?? 500));

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [rules, newsList] = await Promise.all([
    prisma.tagRule.findMany({ include: { tag: true }, orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }] }),
    prisma.news.findMany({
      where: {
        status: 'ACTIVE',
        OR: [
          { publishedAt: { gte: since } },
          { crawledAt: { gte: since } },
        ],
      },
      orderBy: { publishedAt: 'desc' },
      take: limit,
      select: { id: true, title: true, summary: true, content: true, tags: true },
    }),
  ]);

  let linksCreated = 0;
  for (const n of newsList) {
    const matchedTagIds: string[] = [];
    for (const r of rules) {
      const text = buildText(r.field, n);
      if (r.pattern && text && includesInsensitive(text, r.pattern)) {
        matchedTagIds.push(r.tagId);
      }
    }
    // De-duplicate
    const unique = Array.from(new Set(matchedTagIds));
    for (const tagId of unique) {
      try {
        await prisma.newsTag.upsert({
          where: { newsId_tagId: { newsId: n.id, tagId } as any },
          update: {},
          create: { newsId: n.id, tagId },
        });
        linksCreated++;
      } catch {}
    }
    // Update convenience CSV column
    if (unique.length) {
      const tagRows = await prisma.tag.findMany({ where: { id: { in: unique } }, select: { slug: true } });
      const csv = tagRows.map(t => t.slug).join(',');
      await prisma.news.update({ where: { id: n.id }, data: { tags: csv } });
    }
  }

  return { success: true, processed: newsList.length, linksCreated };
}
