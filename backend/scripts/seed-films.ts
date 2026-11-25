import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pool } from '../src/lib/db.js';
import { filmCreateSchema } from '../src/schemas/film.js';

const seedPath = join(process.cwd(), 'seed', 'films.json');
const raw = JSON.parse(readFileSync(seedPath, 'utf8')) as unknown[];

let inserted = 0;
let skipped = 0;

try {
  for (const item of [...raw].reverse()) {
    const parsed = filmCreateSchema.safeParse(item);

    if (!parsed.success) {
      console.error(
        `Skip data tidak valid: ${parsed.error.issues[0]?.message ?? 'unknown'}`
      );
      skipped += 1;
      continue;
    }

    const film = parsed.data;

    const existing = await pool.query<{ id: string }>(
      `select id from public.films
       where title = $1 and release_year is not distinct from $2`,
      [film.title, film.release_year ?? null]
    );

    if ((existing.rowCount ?? 0) > 0) {
      skipped += 1;
      continue;
    }

    await pool.query(
      `insert into public.films
        (kind, title, synopsis, genre, release_year, duration_minutes, director,
         cast_members, poster_url, backdrop_url, created_by)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, null)`,
      [
        film.kind,
        film.title,
        film.synopsis ?? null,
        film.genre ?? null,
        film.release_year ?? null,
        film.duration_minutes ?? null,
        film.director ?? null,
        film.cast ?? null,
        film.poster_url ?? null,
        film.backdrop_url ?? null
      ]
    );

    inserted += 1;
    console.log(`Seed: ${film.title}`);
  }

  console.log(`Selesai. inserted=${inserted}, skipped=${skipped}`);
} catch (error) {
  console.error(`Seed gagal: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  await pool.end().catch(() => undefined);
}
