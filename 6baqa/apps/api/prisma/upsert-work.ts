import { Prisma, PrismaClient } from '@prisma/client';
import { readFileSync } from 'node:fs';

/** Upsert one work from a JSON file (AuthoredWork shape) by slug.
 *  Usage: DATABASE_URL=... npx ts-node --transpile-only prisma/upsert-work.ts work.json
 *  New works go to the end of the order. */
const prisma = new PrismaClient();

async function main() {
  const file = process.argv[2];
  if (!file) throw new Error('usage: upsert-work.ts <work.json>');
  const w = JSON.parse(readFileSync(file, 'utf8'));
  const nullableJson = (v: unknown) =>
    v == null ? Prisma.JsonNull : (v as Prisma.InputJsonValue);
  const json = (v: unknown) => (v ?? null) as Prisma.InputJsonValue;

  const existing = await prisma.work.findUnique({ where: { slug: w.slug } });
  const order =
    existing?.order ??
    ((await prisma.work.aggregate({ _max: { order: true } }))._max.order ?? -1) + 1;

  const data: Prisma.WorkUncheckedCreateInput = {
    slug: w.slug,
    order,
    title: w.title,
    kind: w.kind ?? 'tools',
    category: w.category ?? '',
    year: w.year ?? '',
    description: w.description ?? '',
    tagline: w.tagline ?? '',
    tags: json(w.tags ?? []),
    facts: json(w.facts ?? []),
    socials: json(w.socials ?? []),
    reel: json(w.reel),
    website: nullableJson(w.website),
    modules: nullableJson(w.modules),
    ru: nullableJson(w.ru),
    poster: w.poster ?? null,
    preview: w.preview ?? null,
  };
  await prisma.work.upsert({ where: { slug: w.slug }, update: data, create: data });
  // eslint-disable-next-line no-console
  console.log(`${existing ? 'updated' : 'created'} ${w.slug} (order ${order})`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });
