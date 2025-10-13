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

  const [rows, total] = await Promise.all([
    prisma.source.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.source.count({ where }),
  ]);

  const items = rows.map(toApiSource);
  return { success: true, page, limit, total, items };
}

export async function getSourceById(id: string) {
  const row = await prisma.source.findUnique({ where: { id } });
  const item = row ? toApiSource(row) : null;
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
  const row = await prisma.source.create({
    data: { id: payload.id, ...data },
  });
  return { success: true, item: toApiSource(row) } as any;
}

export async function updateSource(id: string, payload: Partial<UpsertSourceInput>) {
  const data = normalizePayload(payload);
  const row = await prisma.source.update({ where: { id }, data });
  return { success: true, item: toApiSource(row) } as any;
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

function safeParseJSON(s: any): any {
  if (s === null || s === undefined) return {};
  if (typeof s !== 'string') return s;
  try { return JSON.parse(s); } catch { return {}; }
}

function toISO(d: any): string | null {
  if (!d) return null;
  try { return new Date(d).toISOString(); } catch { return null; }
}

function toApiSource(row: any) {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    config: safeParseJSON(row.config),
    interval: row.interval,
    enabled: !!row.enabled,
    createdAt: toISO(row.createdAt) || undefined,
    updatedAt: toISO(row.updatedAt) || undefined,
    lastCrawled: toISO(row.lastCrawled) || undefined,
  };
}
