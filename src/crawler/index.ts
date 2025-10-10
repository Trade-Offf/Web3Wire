import { prisma } from '@/database';
import { createAdapter } from '@/crawler/factory';
import { saveResults } from '@/crawler/base';

export async function crawlSource(sourceId: string) {
  const src = await prisma.source.findUnique({ where: { id: sourceId } });
  if (!src || !src.enabled) return { success: false, reason: 'Source not found or disabled' };

  const adapter = createAdapter(src.type);
  if (!adapter) return { success: false, reason: 'Unknown source type' };

  const config = safeParseJSON(src.config);
  const items = await adapter.fetch({ sourceId: src.id, config });
  const saved = await saveResults(src.id, items);
  await prisma.source.update({ where: { id: src.id }, data: { lastCrawled: new Date() } });
  return { success: true, ...saved };
}

export async function crawlAllEnabled(limit?: number) {
  const sources = await prisma.source.findMany({ where: { enabled: true } });
  let totalSaved = 0; let totalUpdated = 0; let totalItems = 0;
  for (const s of sources.slice(0, limit ?? sources.length)) {
    const res = await crawlSource(s.id);
    if ((res as any).success) {
      totalSaved += (res as any).saved || 0;
      totalUpdated += (res as any).updated || 0;
      totalItems += (res as any).total || 0;
    }
  }
  return { success: true, totalSaved, totalUpdated, totalItems };
}

function safeParseJSON(s: string | null | undefined): any {
  if (!s) return {};
  try { return JSON.parse(s); } catch { return {}; }
}
