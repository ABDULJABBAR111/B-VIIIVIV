// Penyimpanan booking & penahanan kursi.
// - Ada DATABASE_URL  -> PostgreSQL (Neon / Supabase / Vercel Postgres / Postgres biasa). Dipakai di produksi.
// - Tidak ada         -> file JSON .data/db.json (demo lokal, sama seperti sebelumnya).
// Bentuk fungsi withDb(fn) tidak berubah, jadi route API (hold, book, seats) tidak perlu diubah.
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes, randomUUID } from 'crypto';
import postgres from 'postgres';

export type Hold = { id: string; showId: string; seats: string[]; expiresAt: number };
export type Booking = {
  code: string;
  showId: string;
  seats: string[];
  name: string;
  phone: string;
  method: string;
  total: number;
  createdAt: number;
};
type DB = { holds: Hold[]; bookings: Booking[] };

/* ====================== PostgreSQL ====================== */

type Sql = ReturnType<typeof postgres>;
// Disimpan di globalThis agar semua route (dan hot-reload saat dev) memakai satu klien yang sama.
const g = globalThis as unknown as { __btSql?: Sql; __btReady?: Promise<void> };

export function getSql(): Sql {
  g.__btSql ??= postgres(process.env.DATABASE_URL!, {
    // Neon/Supabase mewajibkan SSL. Untuk Postgres lokal tanpa SSL isi DATABASE_SSL=off
    ssl: process.env.DATABASE_SSL === 'off' ? false : 'require',
    max: 4, // beberapa koneksi, supaya pembacaan tidak antre di belakang transaksi tulis
    idle_timeout: 20,
    connect_timeout: 10,
    prepare: false, // aman untuk pooler (pgbouncer)
    onnotice: () => {},
  });
  return g.__btSql;
}

/** Membuat tabel kalau belum ada. Kalau semuanya sudah siap, hanya satu query ringan (tanpa DDL yang mengunci tabel). */
function ensureSchema(sql: Sql) {
  g.__btReady ??= (async () => {
    const ok = await sql`select relname, relrowsecurity from pg_class
      where relnamespace = 'public'::regnamespace and relname in ('holds', 'bookings')`;
    if (ok.length === 2 && ok.every((r) => r.relrowsecurity)) return;

    await sql`create table if not exists holds (
      id text primary key,
      show_id text not null,
      seats jsonb not null,
      expires_at bigint not null
    )`;
    await sql`create index if not exists holds_show_idx on holds (show_id)`;
    await sql`create table if not exists bookings (
      code text primary key,
      show_id text not null,
      seats jsonb not null,
      name text not null,
      phone text not null,
      method text not null,
      total integer not null,
      created_at bigint not null
    )`;
    await sql`create index if not exists bookings_show_idx on bookings (show_id)`;
    // Supabase: tutup akses lewat API publik (anon key). Koneksi aplikasi memakai role postgres, jadi tidak terpengaruh.
    await sql`alter table holds enable row level security`;
    await sql`alter table bookings enable row level security`;
  })().catch((e) => {
    g.__btReady = undefined;
    throw e;
  });
  return g.__btReady;
}

type Rows = Record<string, unknown>[];
function toDb(holdRows: Rows, bookRows: Rows): DB {
  return {
    holds: holdRows.map((r) => ({ id: r.id as string, showId: r.show_id as string, seats: r.seats as string[], expiresAt: Number(r.expires_at) })),
    bookings: bookRows.map((r) => ({
      code: r.code as string,
      showId: r.show_id as string,
      seats: r.seats as string[],
      name: r.name as string,
      phone: r.phone as string,
      method: r.method as string,
      total: Number(r.total),
      createdAt: Number(r.created_at),
    })),
  };
}

/** Membaca seluruh data (2 query berbarengan, tanpa transaksi). Hold yang kedaluwarsa tidak ikut. */
async function load(sql: Sql): Promise<DB> {
  const [h, b] = await Promise.all([
    sql`select id, show_id, seats, expires_at from holds where expires_at > ${Date.now()}`,
    sql`select code, show_id, seats, name, phone, method, total, created_at from bookings`,
  ]);
  return toDb(h, b);
}

async function withPg<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const sql = getSql();
  await ensureSchema(sql);

  // Jalur cepat (tanpa transaksi dan tanpa kunci): jalankan fn pada salinan data.
  // Kalau fn tidak mengubah apa pun (cek kursi, baca tiket, dll.), hasilnya langsung dipakai.
  const snap = await load(sql);
  const before = JSON.stringify(snap);
  const probe = JSON.parse(before) as DB;
  const first = await fn(probe);
  if (JSON.stringify(probe) === before) return first;

  // Jalur tulis: ulangi di dalam transaksi dengan kunci global, memakai data terbaru
  // (mencegah double-booking: dua request tidak bisa menulis bersamaan).
  const out = await sql.begin(async (tx) => {
    // Lima perintah ini dikirim berbarengan (urutannya tetap): batas waktu, kunci, bersihkan hold lama, lalu baca data terbaru.
    const [, , , h, b] = await Promise.all([
      tx`set local lock_timeout = '8s'`, // lebih baik gagal cepat daripada menggantung
      tx`select pg_advisory_xact_lock(7440144)`,
      tx`delete from holds where expires_at <= ${Date.now()}`,
      tx`select id, show_id, seats, expires_at from holds`,
      tx`select code, show_id, seats, name, phone, method, total, created_at from bookings`,
    ]);
    const db = toDb(h, b);
    const beforeH = new Map(db.holds.map((h) => [h.id, JSON.stringify(h)]));
    const beforeB = new Map(db.bookings.map((b) => [b.code, JSON.stringify(b)]));

    const result = await fn(db);

    // tulis hanya yang berubah, semua dikirim berbarengan (pipelining)
    const jobs: PromiseLike<unknown>[] = [];
    const nowH = new Set(db.holds.map((h) => h.id));
    const goneH = [...beforeH.keys()].filter((id) => !nowH.has(id));
    if (goneH.length) jobs.push(tx`delete from holds where id = any(${goneH})`);
    for (const h of db.holds) {
      if (beforeH.get(h.id) === JSON.stringify(h)) continue;
      jobs.push(tx`insert into holds (id, show_id, seats, expires_at)
        values (${h.id}, ${h.showId}, ${tx.json(h.seats)}, ${h.expiresAt})
        on conflict (id) do update set show_id = excluded.show_id, seats = excluded.seats, expires_at = excluded.expires_at`);
    }
    const nowB = new Set(db.bookings.map((b) => b.code));
    const goneB = [...beforeB.keys()].filter((c) => !nowB.has(c));
    if (goneB.length) jobs.push(tx`delete from bookings where code = any(${goneB})`);
    for (const b of db.bookings) {
      if (beforeB.get(b.code) === JSON.stringify(b)) continue;
      jobs.push(tx`insert into bookings (code, show_id, seats, name, phone, method, total, created_at)
        values (${b.code}, ${b.showId}, ${tx.json(b.seats)}, ${b.name}, ${b.phone}, ${b.method}, ${b.total}, ${b.createdAt})
        on conflict (code) do update set show_id = excluded.show_id, seats = excluded.seats, name = excluded.name,
          phone = excluded.phone, method = excluded.method, total = excluded.total, created_at = excluded.created_at`);
    }
    await Promise.all(jobs);
    return result;
  });
  return out as T;
}

/* ====================== File JSON (demo lokal) ====================== */

const FILE = path.join(process.cwd(), '.data', 'db.json');

async function read(): Promise<DB> {
  try {
    const db = JSON.parse(await fs.readFile(FILE, 'utf8')) as DB;
    db.holds = (db.holds ?? []).filter((h) => h.expiresAt > Date.now());
    db.bookings = db.bookings ?? [];
    return db;
  } catch {
    return { holds: [], bookings: [] };
  }
}
async function write(db: DB) {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  const tmp = FILE + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(db, null, 2));
  await fs.rename(tmp, FILE);
}

// Antrean sederhana agar dua request tidak menulis bersamaan.
let chain: Promise<unknown> = Promise.resolve();
function withFile<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const db = await read();
    const result = await fn(db);
    await write(db);
    return result;
  });
  chain = run.catch(() => undefined);
  return run;
}

/* ====================== API publik (tidak berubah) ====================== */

export function withDb<T>(fn: (db: DB) => T | Promise<T>): Promise<T> {
  return process.env.DATABASE_URL ? withPg(fn) : withFile(fn);
}

/** Jalur cepat pembayaran: hanya 2 kali bolak-balik ke database (sebelumnya sekitar 5).
 *  Hold dibaca, lalu hold dihapus dan booking disimpan dalam SATU perintah atomik, jadi satu hold tidak bisa dipakai dua kali. */
export async function bookFromHold(
  holdId: string,
  info: { name: string; phone: string; method: string },
  priceOf: (seat: string) => number,
): Promise<Booking | null> {
  if (!process.env.DATABASE_URL) {
    return withFile((db) => {
      const hold = db.holds.find((h) => h.id === holdId);
      if (!hold) return null;
      const booking: Booking = {
        code: newBookingCode(), showId: hold.showId, seats: hold.seats, ...info,
        total: hold.seats.reduce((t, s) => t + priceOf(s), 0), createdAt: Date.now(),
      };
      db.bookings.push(booking);
      db.holds = db.holds.filter((h) => h.id !== holdId);
      return booking;
    });
  }
  const sql = getSql();
  await ensureSchema(sql);
  const now = Date.now();
  const [h] = await sql`select show_id, seats from holds where id = ${holdId} and expires_at > ${now}`;
  if (!h) return null;
  const seats = h.seats as string[];
  const total = seats.reduce((t, s) => t + priceOf(s), 0);
  const code = newBookingCode();
  const rows = await sql`
    with h as (delete from holds where id = ${holdId} and expires_at > ${now} returning show_id, seats)
    insert into bookings (code, show_id, seats, name, phone, method, total, created_at)
    select ${code}::text, show_id, seats, ${info.name}::text, ${info.phone}::text, ${info.method}::text, ${total}::int, ${now}::bigint from h
    returning code`;
  if (!rows.length) return null; // hold keburu dipakai/habis
  return { code, showId: h.show_id as string, seats, ...info, total, createdAt: now };
}

export const newHoldId = () => randomUUID();

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa O/0/I/1
export function newBookingCode() {
  const b = randomBytes(6);
  return Array.from(b, (x) => ALPHABET[x % ALPHABET.length]).join('');
}