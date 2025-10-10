import 'dotenv/config';
import { prisma } from '@/database';

async function main() {
  // Expect JSON array from STDIN or environment variable
  const json = process.env.SOURCES_JSON || '';
  const raw = json || await new Promise<string>(resolve => {
    let data='';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', chunk => data += chunk);
    process.stdin.on('end', () => resolve(data));
    process.stdin.resume();
  });

  const list = JSON.parse(raw || '[]');
  let created=0, updated=0;
  for (const s of list) {
    const res = await prisma.source.upsert({
      where: { id: s.id },
      update: { name: s.name, type: s.type, config: typeof s.config==='string'? s.config: JSON.stringify(s.config), interval: s.interval ?? 10, enabled: s.enabled ?? true },
      create: { id: s.id, name: s.name, type: s.type, config: typeof s.config==='string'? s.config: JSON.stringify(s.config), interval: s.interval ?? 10, enabled: s.enabled ?? true },
      select: { createdAt: true, updatedAt: true },
    });
    if ((res as any).createdAt.getTime() === (res as any).updatedAt.getTime()) created++; else updated++;
  }
  console.log(JSON.stringify({ success: true, created, updated, total: list.length }));
}

main().catch(err => { console.error(err); process.exit(1); });
