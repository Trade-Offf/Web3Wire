import 'dotenv/config';
import { prisma } from '@/database';

async function main() {
  // Expect JSON array of tags and optional rules
  const json = process.env.TAGS_JSON || '';
  const raw = json || await new Promise<string>(resolve => {
    let data='';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', chunk => data += chunk);
    process.stdin.on('end', () => resolve(data));
    process.stdin.resume();
  });

  const list = JSON.parse(raw || '[]');
  let created=0, updated=0, rulesUpserted=0;
  for (const t of list) {
    const tag = await prisma.tag.upsert({
      where: { slug: t.slug },
      update: { label: t.label, region: t.region ?? null, updatedAt: new Date() },
      create: { slug: t.slug, label: t.label, region: t.region ?? null },
    });
    if (tag.createdAt.getTime() === tag.updatedAt.getTime()) created++; else updated++;

    if (Array.isArray(t.rules)) {
      for (const r of t.rules) {
        await prisma.tagRule.upsert({
          where: { id: r.id ?? `${tag.id}:${r.pattern}` },
          update: { pattern: r.pattern, field: r.field ?? 'title+summary+content', priority: r.priority ?? 0, tagId: tag.id },
          create: { id: r.id ?? `${tag.id}:${r.pattern}`, pattern: r.pattern, field: r.field ?? 'title+summary+content', priority: r.priority ?? 0, tagId: tag.id },
        });
        rulesUpserted++;
      }
    }
  }
  console.log(JSON.stringify({ success: true, created, updated, rulesUpserted, total: list.length }));
}

main().catch(err => { console.error(err); process.exit(1); });
