// Akun pengguna + tautan tiket ke akun.
// - Ada DATABASE_URL -> tabel `users` dan `user_bookings` di PostgreSQL (dibuat otomatis).
// - Tidak ada        -> file .data/users.json (demo lokal).
import { promises as fs } from 'fs';
import path from 'path';
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual } from 'crypto';
import { promisify } from 'util';
import { getSql } from './store';

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export type User = { id: string; name: string; email: string; phone: string; passHash: string; createdAt: number };
export type PublicUser = Omit<User, 'passHash'>;

export const normEmail = (e: string) => e.trim().toLowerCase();
/** 0812..., +62812..., 62812... dianggap nomor yang sama. */
export const normPhone = (p: string) => {
  const d = p.replace(/\D/g, '');
  return d.startsWith('62') ? '0' + d.slice(2) : d;
};

export async function hashPassword(pw: string) {
  const salt = randomBytes(16);
  const key = await scrypt(pw, salt, 64);
  return `scrypt$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function checkPassword(pw: string, stored: string) {
  const [alg, saltHex, keyHex] = stored.split('$');
  if (alg !== 'scrypt' || !saltHex || !keyHex) return false;
  const key = await scrypt(pw, Buffer.from(saltHex, 'hex'), 64);
  const want = Buffer.from(keyHex, 'hex');
  return key.length === want.length && timingSafeEqual(key, want);
}

/** Dipakai agar waktu respons login tidak membedakan email terdaftar atau tidak. */
export const DUMMY_HASH = 'scrypt$00000000000000000000000000000000$' + '00'.repeat(64);

export const toPublic = ({ passHash: _p, ...u }: User): PublicUser => u;

/* ====================== PostgreSQL ====================== */

// Disimpan di globalThis: satu status "tabel siap" dan satu cache untuk semua route (juga saat hot-reload).
const g = globalThis as unknown as { __btUsersReady?: Promise<void>; __btUserCache?: Map<string, { u: User; exp: number }> };

/** Membuat tabel kalau belum ada. Kalau sudah siap, hanya satu query ringan (tanpa DDL yang mengunci tabel). */
function ensure() {
  const sql = getSql();
  g.__btUsersReady ??= (async () => {
    const ok = await sql`select relname, relrowsecurity from pg_class
      where relnamespace = 'public'::regnamespace and relname in ('users', 'user_bookings')`;
    if (ok.length === 2 && ok.every((r) => r.relrowsecurity)) return;

    await sql`create table if not exists users (
      id text primary key,
      name text not null,
      email text not null unique,
      phone text not null,
      pass_hash text not null,
      created_at bigint not null
    )`;
    await sql`create table if not exists user_bookings (
      code text primary key,
      user_id text not null,
      created_at bigint not null
    )`;
    await sql`create index if not exists user_bookings_user_idx on user_bookings (user_id)`;
    await sql`alter table users enable row level security`;
    await sql`alter table user_bookings enable row level security`;
  })().catch((e) => {
    g.__btUsersReady = undefined;
    throw e;
  });
  return g.__btUsersReady;
}

const rowToUser = (r: Record<string, unknown>): User => ({
  id: r.id as string,
  name: r.name as string,
  email: r.email as string,
  phone: r.phone as string,
  passHash: r.pass_hash as string,
  createdAt: Number(r.created_at),
});

const pg = {
  async byEmail(email: string) {
    await ensure();
    const rows = await getSql()`select * from users where email = ${email} limit 1`;
    return rows[0] ? rowToUser(rows[0]) : null;
  },
  async byId(id: string) {
    await ensure();
    const rows = await getSql()`select * from users where id = ${id} limit 1`;
    return rows[0] ? rowToUser(rows[0]) : null;
  },
  async create(u: User) {
    await ensure();
    try {
      await getSql()`insert into users (id, name, email, phone, pass_hash, created_at)
        values (${u.id}, ${u.name}, ${u.email}, ${u.phone}, ${u.passHash}, ${u.createdAt})`;
    } catch (e) {
      if ((e as { code?: string }).code === '23505') throw new Error('EMAIL_TAKEN');
      throw e;
    }
  },
  async link(code: string, userId: string): Promise<'ok' | 'taken'> {
    await ensure();
    const sql = getSql();
    await sql`insert into user_bookings (code, user_id, created_at) values (${code}, ${userId}, ${Date.now()}) on conflict (code) do nothing`;
    const rows = await sql`select user_id from user_bookings where code = ${code}`;
    return rows[0]?.user_id === userId ? 'ok' : 'taken';
  },
  async codes(userId: string) {
    await ensure();
    const rows = await getSql()`select code from user_bookings where user_id = ${userId}`;
    return rows.map((r) => r.code as string);
  },
};

/* ====================== File JSON (demo lokal) ====================== */

type FileDB = { users: User[]; links: { code: string; userId: string }[] };
const FILE = path.join(process.cwd(), '.data', 'users.json');
let chain: Promise<unknown> = Promise.resolve();

async function readFile(): Promise<FileDB> {
  try {
    const d = JSON.parse(await fs.readFile(FILE, 'utf8')) as FileDB;
    return { users: d.users ?? [], links: d.links ?? [] };
  } catch {
    return { users: [], links: [] };
  }
}
function withFile<T>(fn: (db: FileDB) => T | Promise<T>): Promise<T> {
  const run = chain.then(async () => {
    const db = await readFile();
    const out = await fn(db);
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    const tmp = FILE + '.tmp';
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, FILE);
    return out;
  });
  chain = run.catch(() => undefined);
  return run;
}

const file = {
  byEmail: (email: string) => withFile((db) => db.users.find((u) => u.email === email) ?? null),
  byId: (id: string) => withFile((db) => db.users.find((u) => u.id === id) ?? null),
  create: (u: User) =>
    withFile((db) => {
      if (db.users.some((x) => x.email === u.email)) throw new Error('EMAIL_TAKEN');
      db.users.push(u);
    }),
  link: (code: string, userId: string) =>
    withFile((db): 'ok' | 'taken' => {
      const ex = db.links.find((l) => l.code === code);
      if (ex) return ex.userId === userId ? 'ok' : 'taken';
      db.links.push({ code, userId });
      return 'ok';
    }),
  codes: (userId: string) => withFile((db) => db.links.filter((l) => l.userId === userId).map((l) => l.code)),
};

/* ====================== API publik ====================== */

const be = () => (process.env.DATABASE_URL ? pg : file);

export const findUserByEmail = (email: string) => be().byEmail(normEmail(email));
const userCache = (g.__btUserCache ??= new Map());
/** Dipanggil di setiap halaman (header), jadi hasilnya disimpan 60 detik di memori. */
export async function findUserById(id: string): Promise<User | null> {
  const c = userCache.get(id);
  if (c && c.exp > Date.now()) return c.u;
  const u = await be().byId(id);
  if (u) {
    if (userCache.size > 2000) userCache.clear();
    userCache.set(id, { u, exp: Date.now() + 60_000 });
  }
  return u;
}
export const linkBooking = (code: string, userId: string) => be().link(code, userId);
export const bookingCodesOf = (userId: string) => be().codes(userId);

export async function createUser(i: { name: string; email: string; phone: string; password: string }): Promise<User> {
  const u: User = {
    id: randomUUID(),
    name: i.name.trim(),
    email: normEmail(i.email),
    phone: normPhone(i.phone),
    passHash: await hashPassword(i.password),
    createdAt: Date.now(),
  };
  await be().create(u);
  return u;
}
