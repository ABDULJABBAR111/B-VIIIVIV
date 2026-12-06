// Membuat tabel di database dari db/schema.sql. Jalankan sekali:
//   node --env-file=.env.local scripts/setup-db.mjs
// (perlu Node 20.6 ke atas dan `npm i postgres`)
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';

const url = process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL belum diisi. Isi dulu di .env.local');
  process.exit(1);
}

const sql = postgres(url, {
  ssl: process.env.DATABASE_SSL === 'off' ? false : 'require',
  max: 1,
  prepare: false,
  onnotice: () => {},
});

try {
  const schema = await readFile(new URL('../db/schema.sql', import.meta.url), 'utf8');
  await sql.unsafe(schema);
  const t = await sql`select table_name from information_schema.tables where table_schema = 'public' and table_name in ('holds', 'bookings') order by 1`;
  console.log('Selesai. Tabel tersedia:', t.map((r) => r.table_name).join(', '));
} catch (e) {
  console.error('Gagal:', e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
