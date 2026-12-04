import { getDb } from '../../../db/server.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export function GET(): Response {
  const db = getDb();
  const sqlite = (db.prepare('SELECT sqlite_version() AS version').get() as { version: string })
    .version;
  const vec = (db.prepare('SELECT vec_version() AS version').get() as { version: string }).version;
  const migrations = (
    db.prepare('SELECT count(*) AS n FROM schema_migrations').get() as { n: number }
  ).n;

  return Response.json({ sqlite, vec, migrations });
}
