import Queue from 'bull';
import { redis } from '@/services/redis';
import { crawlSource } from '@/crawler';
import logger from '@/utils/logger';

export default class CrawlerScheduler {
  private queue: Queue.Queue;

  constructor() {
    if (!process.env.REDIS_URL) {
      throw new Error('REDIS_URL not set; scheduler requires Redis');
    }
    this.queue = new Queue('crawler', process.env.REDIS_URL as string);

    this.queue.process(async job => {
      const { sourceId } = job.data as { sourceId: string };
      return await crawlSource(sourceId);
    });

    this.queue.on('completed', (job, res) => {
      logger.info({ jobId: job.id, res }, 'Crawl completed');
    });
    this.queue.on('failed', (job, err) => {
      logger.error({ jobId: job?.id, err }, 'Crawl failed');
    });
  }

  async addSource(sourceId: string) {
    await this.queue.add({ sourceId }, { removeOnComplete: true, removeOnFail: true });
  }

  async scheduleAll(intervalMinutes = 10) {
    // naive scheduler: fetch enabled sources and enqueue repeatable jobs
    const intervalMs = Math.max(1, intervalMinutes) * 60 * 1000;
    await this.queue.add('tick', {}, { repeat: { every: intervalMs } });

    this.queue.process('tick', async () => {
      try {
        const { prisma } = await import('@/database');
        const sources = await prisma.source.findMany({ where: { enabled: true } });
        for (const s of sources) {
          await this.addSource(s.id);
        }
      } catch (e) {
        logger.error({ err: e }, 'tick failed');
      }
    });
  }

  async close() {
    await this.queue.close();
    if (redis) await redis.quit();
  }
}
