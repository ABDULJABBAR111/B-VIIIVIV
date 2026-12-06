// Mengambil film yang sedang tayang dan segera tayang dari TMDB (The Movie Database),
// lalu menulis lib/films.generated.json. Dijalankan manual, atau otomatis sebelum dev/build (--if-stale).
// Cakupan: awal bulan lalu sampai akhir bulan depan, dihitung dari tanggal hari ini (jendela bergeser sendiri tiap bulan).
//
//   node --env-file=.env.local scripts/sync-films.mjs
//
// Env: TMDB_TOKEN (wajib; "API Read Access Token" atau API key v3),
//      TMDB_REGION (bawaan ID), TMDB_LANGUAGE (bawaan id-ID).
// Tanpa TMDB_TOKEN skrip berhenti dengan tenang dan tidak mengubah apa pun.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const API = 'https://api.themoviedb.org/3';
const OUT = fileURLToPath(new URL('../lib/films.generated.json', import.meta.url));
const ARCHIVE_DAYS = 60; // film yang sudah turun layar tetap dikenali supaya tiket lamanya tidak 404

/* ---------- pemetaan ke bentuk data situs ---------- */
const GENRE = {
  'aksi': 'Aksi', 'petualangan': 'Aksi', 'animasi': 'Animasi', 'komedi': 'Komedi', 'kriminal': 'Aksi', 'dokumenter': 'Drama',
  'drama': 'Drama', 'keluarga': 'Animasi', 'fantasi': 'Fantasi', 'sejarah': 'Drama', 'horor': 'Horor', 'musik': 'Drama',
  'misteri': 'Horor', 'romantis': 'Romansa', 'romansa': 'Romansa', 'fiksi ilmiah': 'Fiksi Ilmiah', 'film tv': 'Drama',
  'thriller': 'Aksi', 'perang': 'Aksi', 'barat': 'Aksi',
  // nama bahasa Inggris (kalau terjemahan belum ada)
  'action': 'Aksi', 'adventure': 'Aksi', 'animation': 'Animasi', 'comedy': 'Komedi', 'crime': 'Aksi', 'documentary': 'Drama',
  'family': 'Animasi', 'fantasy': 'Fantasi', 'history': 'Drama', 'horror': 'Horor', 'music': 'Drama', 'mystery': 'Horor',
  'romance': 'Romansa', 'science fiction': 'Fiksi Ilmiah', 'tv movie': 'Drama', 'war': 'Aksi', 'western': 'Aksi',
};
const ART = { Aksi: 'iron', Animasi: 'sun', Horor: 'window', Romansa: 'dusk', 'Fiksi Ilmiah': 'fog', Komedi: 'sun', Drama: 'dusk', Fantasi: 'dusk' };
const TINT = { Aksi: '#7a3a2a', Animasi: '#2a6f9a', Horor: '#5a1f2a', Romansa: '#a04a5a', Komedi: '#a4803c', 'Fiksi Ilmiah': '#2d4f7a', Drama: '#4a5a6a', Fantasi: '#5a3a8a' };
const US_RATING = { G: 'SU', PG: 'SU', 'PG-13': '13+', R: '17+', 'NC-17': '21+' };

export const slugify = (t) =>
  String(t).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

export function mapGenre(names = []) {
  for (const n of names) { const g = GENRE[String(n).toLowerCase()]; if (g) return g; }
  return 'Drama';
}

export function mapRating(releaseDates) {
  const res = releaseDates?.results ?? [];
  const pick = (cc) => res.find((r) => r.iso_3166_1 === cc)?.release_dates?.map((d) => d.certification).find(Boolean);
  const id = pick('ID');
  if (id) return /^(SU|13\+|17\+|21\+)$/i.test(id.trim()) ? id.trim().toUpperCase() : id.trim().replace(/^R(\d+\+)$/i, '$1');
  const us = pick('US');
  return (us && US_RATING[us]) || '13+';
}

/** Jam tayang: dimulai sekitar 10:00 (bergeser per film), jarak = durasi + 25 menit, selesai sebelum 23:15. */
export function makeTimes(id, duration) {
  const step = Math.ceil((duration + 25) / 5) * 5;
  let t = 10 * 60 + (hash(id) % 4) * 15;
  const out = [];
  while (t + duration <= 23 * 60 + 15 && out.length < 6) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`);
    t += step;
  }
  return out;
}

const splitTitle = (t) => {
  if (t.includes(': ')) { const [a, ...b] = t.split(': '); return [a + ':', b.join(': ')]; }
  const w = t.split(' ');
  if (w.length < 3) return [t];
  const mid = Math.ceil(w.length / 2);
  return [w.slice(0, mid).join(' '), w.slice(mid).join(' ')];
};

export const posterRef = (poster, backdrop) => `tmdb:${poster}${backdrop ? `|${backdrop}` : ''}`;
const todayJakarta = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });

/* ---------- akses TMDB ---------- */
function makeClient(token, fetchImpl, language, region) {
  const v4 = token.length > 40; // token baca (JWT) vs API key v3
  async function get(path, params = {}) {
    const url = new URL(API + path);
    const q = { language, ...params };
    for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    if (!v4) url.searchParams.set('api_key', token);
    for (let attempt = 0; ; attempt++) {
      const res = await fetchImpl(url, { headers: v4 ? { Authorization: `Bearer ${token}`, accept: 'application/json' } : { accept: 'application/json' } });
      if (res.status === 429 && attempt < 3) { await new Promise((r) => setTimeout(r, (Number(res.headers.get('retry-after')) || 2) * 1000)); continue; }
      if (!res.ok) throw new Error(`TMDB ${path} -> HTTP ${res.status}`);
      return res.json();
    }
  }
  return { get, region };
}

/* ---------- inti: bangun katalog ---------- */
// Jendela bulan dihitung dari tanggal hari ini: awal bulan lalu .. akhir bulan ini = sedang tayang, bulan depan = segera tayang.
const pad = (n) => String(n).padStart(2, '0');
function monthShift(today, n) {
  const [y, m] = today.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return [Math.floor(t / 12), (t % 12) + 1];
}
export const firstOf = (today, n) => { const [y, m] = monthShift(today, n); return `${y}-${pad(m)}-01`; };
export const lastOf = (today, n) => { const [y, m] = monthShift(today, n); return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10); };

export async function buildCatalog({ token, fetchImpl = fetch, language = 'id-ID', region = 'ID', limitNow = 24, limitSoon = 20, previous = null, today = todayJakarta(), log = () => {} }) {
  const { get } = makeClient(token, fetchImpl, language, region);
  const from = firstOf(today, -1);
  const curEnd = lastOf(today, 0);
  const nextStart = firstOf(today, 1);
  const nextEnd = lastOf(today, 1);

  // film yang rilis di bioskop wilayah ini pada rentang tanggal tertentu, paling populer dulu
  async function discover(gte, lte, pages) {
    const out = [];
    for (let page = 1; page <= pages; page++) {
      const r = await get('/discover/movie', { region, with_release_type: '2|3', sort_by: 'popularity.desc', include_adult: false, 'release_date.gte': gte, 'release_date.lte': lte, page });
      out.push(...(r.results ?? []));
      if (page >= (r.total_pages ?? 1)) break;
    }
    return out.filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i && m.poster_path && !m.adult && m.release_date);
  }

  // tanggal rilis bioskop di wilayah ini (lebih tepat daripada tanggal rilis global)
  const regionDate = (rd, fallback) => {
    const rows = rd?.results?.find((x) => x.iso_3166_1 === region)?.release_dates ?? [];
    const ds = rows.filter((x) => x.type === 2 || x.type === 3).map((x) => String(x.release_date).slice(0, 10)).filter(Boolean).sort();
    return ds[0] || fallback;
  };

  const used = new Set();
  async function load(m) {
    let d;
    try {
      d = await get(`/movie/${m.id}`, { append_to_response: 'release_dates,images', include_image_language: 'null,id,en' });
    } catch (e) { log(`lewati ${m.title}: ${e.message}`); return null; }
    let overview = (d.overview || '').trim();
    if (!overview) overview = ((await get(`/movie/${m.id}`, { language: 'en-US' }).catch(() => ({}))).overview || '').trim();
    const rel = regionDate(d.release_dates, m.release_date);
    const duration = d.runtime > 40 ? d.runtime : 110;
    const genre = mapGenre((d.genres ?? []).map((g) => g.name));
    const textless = (d.images?.backdrops ?? []).filter((b) => !b.iso_639_1).sort((a, b) => b.vote_average - a.vote_average)[0]?.file_path;
    const backdrop = textless || d.backdrop_path || m.backdrop_path || null;
    let id = slugify(d.title || m.title) || `film-${m.id}`;
    if (used.has(id)) id = `${id}-${m.id}`;
    const title = (d.title || m.title).trim();
    const times = makeTimes(id, duration);
    if (!times.length) return null;
    used.add(id);
    return {
      id, tmdbId: m.id, title, titleLines: splitTitle(title), genre,
      year: Number(rel.slice(0, 4)), duration,
      rating: mapRating(d.release_dates),
      synopsis: overview || 'Sinopsis belum tersedia.',
      studio: `Studio ${1 + (hash(id) % 12)}`,
      times, art: ART[genre] ?? 'dusk',
      poster: posterRef(d.poster_path || m.poster_path, backdrop),
      tint: TINT[genre] ?? '#4a4f8a', focus: '50% 30%',
      releaseDate: rel, lastSeen: today,
    };
  }

  const nowCands = (await discover(from, curEnd, 3)).slice(0, limitNow + 6);
  const soonCands = (await discover(nextStart, nextEnd, 2)).slice(0, limitSoon + 4);
  const seen = new Set();
  const nowPlaying = [];
  const soon = [];
  for (const m of [...nowCands, ...soonCands]) {
    if (seen.has(m.id)) continue;
    seen.add(m.id);
    const e = await load(m);
    if (!e) continue;
    if (e.releaseDate >= from && e.releaseDate <= curEnd) nowPlaying.push(e);
    else if (e.releaseDate >= nextStart && e.releaseDate <= nextEnd) soon.push(e);
  }

  const upcoming = soon
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate))
    .slice(0, limitSoon)
    .map((e) => ({
      id: e.id, tmdbId: e.tmdbId, title: e.title, genre: e.genre, releaseDate: e.releaseDate, synopsis: e.synopsis,
      poster: e.poster, tint: e.tint, tint2: '#0a0a1c',
      // dibawa supaya jadwal dan durasi sama persis begitu film masuk bulan berjalan (tiket tetap valid)
      year: e.year, duration: e.duration, rating: e.rating, studio: e.studio, times: e.times,
    }));
  nowPlaying.splice(limitNow);

  // film yang sudah turun layar disimpan sementara agar tiket lama tetap bisa dibuka
  const cutoff = new Date(Date.parse(today) - ARCHIVE_DAYS * 86400000).toISOString().slice(0, 10);
  const keep = [...(previous?.nowPlaying ?? []), ...(previous?.archive ?? [])]
    .filter((m) => !nowPlaying.some((x) => x.id === m.id) && (m.lastSeen ?? '0000') >= cutoff)
    .filter((m, i, a) => a.findIndex((x) => x.id === m.id) === i);

  return { syncedAt: new Date().toISOString(), window: today.slice(0, 7), source: 'tmdb', region, nowPlaying, upcoming, archive: keep };
}

/* ---------- jalankan dari terminal ---------- */
async function main() {
  // muat .env.local sendiri (prebuild/predev tidak membawa env), tanpa menimpa env yang sudah ada
  if (!process.env.TMDB_TOKEN) { try { process.loadEnvFile(fileURLToPath(new URL('../.env.local', import.meta.url))); } catch { /* tidak ada */ } }
  const token = process.env.TMDB_TOKEN?.trim();
  if (!token) {
    console.log('[sync-films] TMDB_TOKEN belum diisi, dilewati. Situs memakai daftar film manual.');
    return;
  }
  let previous = null;
  try { previous = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* belum ada */ }
  // --if-stale (dipakai dev/build): lewati bila data masih baru (< 12 jam) dan masih di bulan yang sama; dijalankan manual selalu sinkron
  if (process.argv.includes('--if-stale') && previous?.syncedAt && previous.window === todayJakarta().slice(0, 7) && Date.now() - Date.parse(previous.syncedAt) < 12 * 3600 * 1000) {
    console.log('[sync-films] data masih baru, dilewati.');
    return;
  }
  try {
    const cat = await buildCatalog({
      token, previous,
      region: process.env.TMDB_REGION || 'ID',
      language: process.env.TMDB_LANGUAGE || 'id-ID',
      log: (m) => console.log('[sync-films]', m),
    });
    await writeFile(OUT, JSON.stringify(cat, null, 2) + '\n');
    console.log(`[sync-films] selesai: ${cat.nowPlaying.length} sedang tayang, ${cat.upcoming.length} segera tayang, ${cat.archive.length} arsip.`);
  } catch (e) {
    // gagal jaringan/kunci salah tidak boleh menggagalkan build; daftar lama tetap dipakai
    console.warn('[sync-films] gagal, daftar lama dipertahankan:', e.message);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();