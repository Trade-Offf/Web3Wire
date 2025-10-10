import { prisma } from '@/database';

export interface ListSourcesParams {
  page?: number;
  limit?: number;
  search?: string; // match id/name partial
  type?: string;   // RSS | API | HTML
  enabled?: string | boolean; // 'true' | 'false' | boolean
}

function toBool(v: string | boolean | undefined): boolean | undefined {
  if (v === undefined) return undefined;
  if (typeof v === 'boolean') return v;
  const s = v.toString().toLowerCase();
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  return undefined;
}

export async function listSources(params: ListSourcesParams) {
  const page = Math.max(1, Number(params.page || 1));
  const limitRaw = Number(params.limit || 10);
  const limit = Math.max(1, Math.min(100, isNaN(limitRaw) ? 10 : limitRaw));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (params.type) where.type = params.type;
  const enabled = toBool(params.enabled as any);
  if (enabled !== undefined) where.enabled = enabled;

  if (params.search) {
    const q = params.search.trim();
    where.OR = [
      { id: { contains: q, mode: 'insensitive' } },
      { name: { contains: q, mode: 'insensitive' } },
    ];
  }

  const [items, total] = await Promise.all([
    prisma.source.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.source.count({ where }),
  ]);

  return { success: true, page, limit, total, items };
}

export async function getSourceById(id: string) {
  const item = await prisma.source.findUnique({ where: { id } });
  if (!item) return null;
  return { success: true, item };
}

export interface UpsertSourceInput {
  id: string;
  name: string;
  type: string; // RSS | API | HTML
  config: any;  // stored as JSON string internally
  interval?: number;
  enabled?: boolean;
}

function normalizePayload(input: Partial<UpsertSourceInput>) {
  const out: any = {};
  if (input.name !== undefined) out.name = input.name;
  if (input.type !== undefined) out.type = input.type;
  if (input.config !== undefined) out.config = typeof input.config === 'string' ? input.config : JSON.stringify(input.config);
  if (input.interval !== undefined) out.interval = Number(input.interval);
  if (input.enabled !== undefined) out.enabled = Boolean(input.enabled);
  return out;
}

export async function createSource(payload: UpsertSourceInput) {
  const data = normalizePayload(payload);
  // id is required
  return await prisma.source.create({
    data: { id: payload.id, ...data },
  });
}

export async function updateSource(id: string, payload: Partial<UpsertSourceInput>) {
  const data = normalizePayload(payload);
  return await prisma.source.update({ where: { id }, data });
}

export async function deleteSource(id: string) {
  await prisma.source.delete({ where: { id } });
  return { success: true };
}

export async function syncSources(list: UpsertSourceInput[]) {
  let created = 0;
  let updated = 0;
  for (const item of list) {
    const data = normalizePayload(item);
    const res = await prisma.source.upsert({
      where: { id: item.id },
      update: data,
      create: { id: item.id, ...data },
    });
    if ((res as any).createdAt.getTime() === (res as any).updatedAt.getTime()) created++; else updated++;
  }
  return { success: true, created, updated, total: list.length };
}
