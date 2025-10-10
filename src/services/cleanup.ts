import { prisma } from '@/database';
import logger from '@/utils/logger';

export async function cleanupOldNews(retentionDays: number = 30) {
  const now = Date.now();
  const cutoff = new Date(now - retentionDays * 24 * 60 * 60 * 1000);
  const res = await prisma.news.deleteMany({
    where: {
      OR: [
        { publishedAt: { lt: cutoff } },
        { AND: [{ publishedAt: null }, { crawledAt: { lt: cutoff } }] },
      ],
      NOT: { status: 'DELETED' },
    },
  });
  logger.info({ retentionDays, deleted: res.count }, 'cleanup: old news removed');
  return { success: true, deleted: res.count };
}

export function scheduleDailyCleanup(): () => void {
  const retentionDays = parseInt(process.env.RETENTION_DAYS || '30');
  const oneDayMs = 24 * 60 * 60 * 1000;

  // Run once on startup (non-blocking)
  cleanupOldNews(retentionDays).catch(() => {});

  const handle = setInterval(() => {
    cleanupOldNews(retentionDays).catch(() => {});
  }, oneDayMs);

  return () => clearInterval(handle);
}
