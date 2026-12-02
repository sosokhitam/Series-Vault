import { pool } from '../src/lib/db.js';

type IdRow = { id: string };

const confirm = process.env.QA_CLEANUP_CONFIRM === 'yes';
const forceDryRun = process.argv.includes('--dry-run');
const execute = confirm && !forceDryRun;

async function main() {
  const qaUsers = await pool.query<{ id: string; username: string }>(
    `select id, username
     from public.users
     where username like 'qa_%' and role = 'USER'`
  );

  const qaFilms = await pool.query<{ id: string; title: string }>(
    `select id, title
     from public.films
     where title like '[QA]%'`
  );

  const qaPlaylists = await pool.query<IdRow>(
    `select id
     from public.playlists
     where user_id = any($1::uuid[])
        or name like '[QA]%'`,
    [qaUsers.rows.map((user) => user.id)]
  );

  const userIds = qaUsers.rows.map((user) => user.id);
  const filmIds = qaFilms.rows.map((film) => film.id);
  const playlistIds = qaPlaylists.rows.map((playlist) => playlist.id);

  const comments = await pool.query<{ count: number }>(
    `select count(*)::int as count
     from public.comments
     where user_id = any($1::uuid[]) or film_id = any($2::uuid[])`,
    [userIds, filmIds]
  );

  const ratings = await pool.query<{ count: number }>(
    `select count(*)::int as count
     from public.ratings
     where user_id = any($1::uuid[]) or film_id = any($2::uuid[])`,
    [userIds, filmIds]
  );

  const playlistItems = await pool.query<{ count: number }>(
    `select count(*)::int as count
     from public.playlist_items
     where playlist_id = any($1::uuid[])`,
    [playlistIds]
  );

  const sessions = await pool.query<{ count: number }>(
    `select count(*)::int as count
     from public.session
     where sess->>'userId' = any($1::text[])`,
    [userIds]
  );

  console.log('QA cleanup scope');
  console.log(`- QA users: ${qaUsers.rows.length}`);
  console.log(`- QA films: ${qaFilms.rows.length}`);
  console.log(`- QA playlists: ${qaPlaylists.rows.length}`);
  console.log(`- QA comments: ${comments.rows[0]?.count ?? 0}`);
  console.log(`- QA ratings: ${ratings.rows[0]?.count ?? 0}`);
  console.log(`- QA playlist items: ${playlistItems.rows[0]?.count ?? 0}`);
  console.log(`- QA sessions: ${sessions.rows[0]?.count ?? 0}`);

  if (!execute) {
    console.log('Dry run: tidak ada data yang dihapus.');
    console.log('Jalankan dengan QA_CLEANUP_CONFIRM=yes untuk menghapus.');
    return;
  }

  const client = await pool.connect();

  try {
    await client.query('begin');

    await client.query(
      `delete from public.comments
       where user_id = any($1::uuid[]) or film_id = any($2::uuid[])`,
      [userIds, filmIds]
    );

    await client.query(
      `delete from public.ratings
       where user_id = any($1::uuid[]) or film_id = any($2::uuid[])`,
      [userIds, filmIds]
    );

    await client.query(
      `delete from public.playlist_items
       where playlist_id = any($1::uuid[])`,
      [playlistIds]
    );

    await client.query(
      `delete from public.playlists
       where user_id = any($1::uuid[]) or name like '[QA]%'`,
      [userIds]
    );

    await client.query(
      `delete from public.films
       where title like '[QA]%'`
    );

    await client.query(
      `delete from public.session
       where sess->>'userId' = any($1::text[])`,
      [userIds]
    );

    await client.query(
      `update public.users
       set is_active = true
       where id = any($1::uuid[]) and role = 'USER'`,
      [userIds]
    );

    await client.query(
      `delete from public.users
       where username like 'qa_test_%' and role = 'USER'`
    );

    await client.query('commit');
    console.log('QA cleanup selesai. Audit log tidak dihapus.');
  } catch (error) {
    await client.query('rollback').catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}

main()
  .catch((error) => {
    console.error('QA cleanup gagal:', error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end().catch(() => undefined);
  });
