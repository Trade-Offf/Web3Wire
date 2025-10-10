import { prisma } from '@/database';

export async function listSettings() {
  const items = await prisma.appSetting.findMany({ orderBy: { key: 'asc' } });
  return { success: true, items };
}

export async function getSetting(key: string) {
  const item = await prisma.appSetting.findUnique({ where: { key } });
  if (!item) return null;
  return { success: true, item };
}

export async function setSetting(key: string, value: string) {
  const item = await prisma.appSetting.upsert({ where: { key }, update: { value }, create: { key, value } });
  return { success: true, item };
}

export async function deleteSetting(key: string) {
  await prisma.appSetting.delete({ where: { key } });
  return { success: true };
}

export async function setSettingsBulk(obj: Record<string, string>) {
  const keys = Object.keys(obj || {});
  for (const k of keys) {
    await prisma.appSetting.upsert({ where: { key: k }, update: { value: obj[k] }, create: { key: k, value: obj[k] } });
  }
  return { success: true, updated: keys.length };
}
