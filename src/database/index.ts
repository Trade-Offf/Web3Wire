import { PrismaClient } from '@prisma/client';
import logger from '@/utils/logger';

export const prisma = new PrismaClient();

export async function checkDb(): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return true;
  } catch (e) {
    logger.error({ err: e }, 'DB check failed');
    return false;
  }
}
