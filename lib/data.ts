// Data film, jadwal, dan helper tanggal. Aman dipakai di server maupun client.
// Di produksi, ganti isi file ini dengan query ke database (mis. Supabase).
import { COLS, ROWS } from './layout';
import generated from './films.generated.json';

export type Art = 'sun' | 'fog' | 'dusk' | 'iron' | 'window';

export type Movie = {
  id: string;
  title: string;
  titleLines: string[];
  genre: string;
  year: number;
  duration: number; // menit
  rating: string;
  synopsis: string;
  studio: string;
  times: string[];
  /** Dipertahankan agar kompatibel dengan pandangan 3D; layar studio sekarang bergaya IMAX untuk semua film. */
  art: Art;
  /** Awalan berkas poster di /public/posters (tanpa ukuran dan ekstensi): `${poster}-480.webp`, `${poster}-bg.webp`, dst. */
  poster: string;
  /** Warna dominan poster: latar saat gambar dimuat dan pendar banner. */
  tint: string;
  /** Titik fokus saat poster dipotong (banner di HP), format object-position. */
  focus: string;
  /** Hanya untuk film hasil sinkron TMDB. */
  tmdbId?: number;
  releaseDate?: string;
  lastSeen?: string;
};

/** Film yang ditulis tangan. Boleh dikosongkan kalau semua film diambil otomatis dari TMDB (npm run sync:films). */
const MANUAL_MOVIES: Movie[] = [
  {
    id: '3726-mdpl',
    title: '3726 MDPL',
    titleLines: ['3726', 'MDPL'],
    genre: 'Romansa',
    year: 2026,
    duration: 115,
    rating: '13+',
    synopsis:
      'Rangga Raja dan Andini Hangura menjalani perjalanan cinta di tengah pendakian Gunung Rinjani, ketika sosok dari masa lalu Andini hadir kembali dan meminta kesempatan kedua. Adaptasi novel Nurwina Sari karya sutradara Fajar Bustomi.',
    studio: 'Studio 10',
    times: ['10:15', '12:45', '15:15', '17:45', '20:15'],
    art: 'dusk',
    poster: '/posters/3726-mdpl',
    tint: '#b8652a',
    focus: '55% 40%',
  },
  {
    id: 'violent-night-2',
    title: 'Violent Night 2',
    titleLines: ['Violent', 'Night 2'],
    genre: 'Aksi',
    year: 2026,
    duration: 110,
    rating: '17+',
    synopsis:
      'Terjebak di sebuah mal yang nyaris runtuh dan terputus dari Kutub Utara, Santa Claus harus menumpas gerombolan penjahat yang menguasai tempat itu. Aksi brutal bercampur humor gelap di malam Natal, dibintangi David Harbour dan Kristen Bell.',
    studio: 'Studio 11',
    times: ['11:15', '13:30', '15:45', '18:00', '20:30'],
    art: 'window',
    poster: '/posters/violent-night-2',
    tint: '#7a2330',
    focus: '50% 28%',
  },
  {
    id: 'godzilla-minus-zero',
    title: 'Godzilla Minus Zero',
    titleLines: ['Godzilla', 'Minus Zero'],
    genre: 'Aksi',
    year: 2026,
    duration: 135,
    rating: '13+',
    synopsis:
      'Jepang tahun 1949, dua tahun setelah kehancuran akibat serangan Godzilla. Kelanjutan Godzilla Minus One ini mengikuti keluarga Shikishima yang kembali menghadapi ancaman monster raksasa.',
    studio: 'Studio 8',
    times: ['11:00', '14:00', '17:00', '20:15'],
    art: 'fog',
    poster: '/posters/godzilla-minus-zero',
    tint: '#2d4f7a',
    focus: '62% 30%',
  },
  {
    id: 'hexed',
    title: 'Hexed',
    titleLines: ['Hexed'],
    genre: 'Animasi',
    year: 2026,
    duration: 109,
    rating: 'SU',
    synopsis:
      'Billie Doe, remaja yang tumbuh bersama ibunya di dunia sihir bernama Hexe, harus menghadapi rahasia keluarga dan berbagai ancaman yang menyertainya. Petualangan fantasi tentang ibu dan anak dari Walt Disney Animation Studios.',
    studio: 'Studio 7',
    times: ['10:30', '13:00', '15:30', '18:00', '20:30'],
    art: 'dusk',
    poster: '/posters/hexed',
    tint: '#4a3a8a',
    focus: '60% 35%',
  },
  {
    id: 'the-cat-in-the-hat',
    title: 'The Cat in the Hat',
    titleLines: ['The Cat', 'in the Hat'],
    genre: 'Animasi',
    year: 2026,
    duration: 114,
    rating: 'SU',
    synopsis:
      'Si Kucing Bertopi menerima tugas tersulitnya: menghibur dua kakak-beradik yang kesulitan beradaptasi setelah pindah ke kota baru. Petualangan penuh kekacauan dan keajaiban dari karya Dr. Seuss, dengan suara Bill Hader.',
    studio: 'Studio 6',
    times: ['10:00', '12:30', '15:00', '17:30'],
    art: 'sun',
    poster: '/posters/the-cat-in-the-hat',
    tint: '#2a6f9a',
    focus: '60% 35%',
  },
  {
    id: 'avengers-endgame',
    title: 'Avengers: Endgame',
    titleLines: ['Avengers:', 'Endgame'],
    genre: 'Aksi',
    year: 2019,
    duration: 181,
    rating: '13+',
    synopsis:
      'Setelah peristiwa dahsyat yang memusnahkan separuh kehidupan di alam semesta, para Avengers yang tersisa berkumpul kembali untuk satu usaha terakhir memulihkan keadaan.',
    studio: 'Studio 1',
    times: ['10:00', '14:00', '18:30', '21:45'],
    art: 'iron',
    poster: '/posters/avengers-endgame',
    tint: '#5d3780',
    focus: '50% 32%',
  },
  {
    id: 'deadpool-wolverine',
    title: 'Deadpool & Wolverine',
    titleLines: ['Deadpool &', 'Wolverine'],
    genre: 'Komedi',
    year: 2024,
    duration: 128,
    rating: '17+',
    synopsis:
      'Wade Wilson terpaksa kembali beraksi dan bekerja sama dengan Wolverine yang enggan, menghadapi ancaman yang bisa mengacaukan seluruh multiverse.',
    studio: 'Studio 2',
    times: ['11:00', '13:45', '16:30', '19:15', '21:30'],
    art: 'iron',
    poster: '/posters/deadpool-wolverine',
    tint: '#a4683c',
    focus: '50% 38%',
  },
  {
    id: 'spider-man-brand-new-day',
    title: 'Spider-Man: Brand New Day',
    titleLines: ['Spider-Man:', 'Brand New Day'],
    genre: 'Aksi',
    year: 2026,
    duration: 144,
    rating: '13+',
    synopsis:
      'Peter Parker menata hidup baru setelah dunia melupakan siapa dirinya, sambil tetap menjaga New York dari ancaman yang bermunculan di jalanan kota.',
    studio: 'Studio 3',
    times: ['10:45', '13:30', '16:15', '19:00', '21:30'],
    art: 'dusk',
    poster: '/posters/spider-man-brand-new-day',
    tint: '#802e32',
    focus: '50% 30%',
  },
  {
    id: 'demon-slayer-infinity-castle',
    title: 'Demon Slayer: Infinity Castle',
    titleLines: ['Demon Slayer:', 'Infinity Castle'],
    genre: 'Anime',
    year: 2025,
    duration: 155,
    rating: '17+',
    synopsis:
      'Tanjiro dan para pemburu iblis terseret ke Benteng Tanpa Batas dan memulai pertempuran penentu melawan para Iblis Kelas Atas.',
    studio: 'Studio 4',
    times: ['12:00', '15:00', '18:15', '21:15'],
    art: 'sun',
    poster: '/posters/demon-slayer-infinity-castle',
    tint: '#805738',
    focus: '50% 45%',
  },
  {
    id: 'iron-man',
    title: 'Iron Man',
    titleLines: ['Iron', 'Man'],
    genre: 'Aksi',
    year: 2008,
    duration: 126,
    rating: '13+',
    synopsis:
      'Miliarder jenius Tony Stark membangun baju zirah besi untuk lolos dari penawanan, lalu memutuskan memakainya untuk melindungi orang lain.',
    studio: 'Studio 5',
    times: ['10:30', '13:00', '15:45', '18:45', '21:00'],
    art: 'iron',
    poster: '/posters/iron-man',
    tint: '#804e39',
    focus: '50% 30%',
  },
  {
    id: 'the-conjuring-last-rites',
    title: 'The Conjuring: Last Rites',
    titleLines: ['The Conjuring:', 'Last Rites'],
    genre: 'Horor',
    year: 2025,
    duration: 135,
    rating: '17+',
    synopsis:
      'Ed dan Lorraine Warren menangani satu kasus terakhir yang menguji keberanian dan keyakinan mereka, di rumah yang menyimpan sesuatu yang tak mau pergi.',
    studio: 'Studio 1',
    times: ['11:30', '16:30', '19:45', '22:00'],
    art: 'window',
    poster: '/posters/the-conjuring-last-rites',
    tint: '#807039',
    focus: '50% 36%',
  },
  {
    id: 'naruto-the-last',
    title: 'The Last: Naruto the Movie',
    titleLines: ['The Last:', 'Naruto the Movie'],
    genre: 'Anime',
    year: 2014,
    duration: 112,
    rating: '13+',
    synopsis:
      'Dua tahun setelah perang besar berakhir, bulan mulai mendekat ke bumi dan Hanabi diculik. Naruto dan kawan-kawan berangkat menyelamatkannya, sementara Naruto belajar memahami perasaannya sendiri.',
    studio: 'Studio 2',
    times: ['10:15', '12:45', '15:15', '17:45'],
    art: 'sun',
    poster: '/posters/naruto-the-last',
    tint: '#ad684e',
    focus: '30% 40%',
  },
  {
    id: 'dilan-1990',
    title: 'Dilan 1990',
    titleLines: ['Dilan', '1990'],
    genre: 'Romansa',
    year: 2018,
    duration: 110,
    rating: '13+',
    synopsis:
      'Milea, siswi pindahan di Bandung, bertemu Dilan, siswa SMA yang unik dan pandai merayu dengan cara tak biasa. Keduanya mulai dekat di tengah masa sekolah tahun 1990.',
    studio: 'Studio 3',
    times: ['10:00', '12:30', '15:00', '17:30', '20:00'],
    art: 'dusk',
    poster: '/posters/dilan-1990',
    tint: '#8e7940',
    focus: '50% 40%',
  },
  {
    id: 'fast-x',
    title: 'Fast X',
    titleLines: ['Fast', 'X'],
    genre: 'Aksi',
    year: 2023,
    duration: 141,
    rating: '13+',
    synopsis:
      'Dominic Toretto dan keluarganya diburu Dante Reyes, putra seorang gembong narkoba yang menyimpan dendam sejak insiden bertahun-tahun lalu. Balapan, ledakan, dan kejar-kejaran lintas negara menanti.',
    studio: 'Studio 9',
    times: ['12:15', '15:15', '18:30', '21:30'],
    art: 'iron',
    poster: '/posters/fast-x',
    tint: '#6b3a2a',
    focus: '55% 30%',
  },
];

/* ---------- Katalog otomatis (TMDB) ---------- */
// lib/films.generated.json diisi oleh scripts/sync-films.mjs. Kalau kosong, situs hanya memakai daftar manual.
type Generated = { syncedAt: string | null; nowPlaying: Movie[]; upcoming: Upcoming[]; archive: Movie[] };
const GEN = generated as unknown as Generated;

const norm = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '');
const manualNames = new Set(MANUAL_MOVIES.map((m) => norm(m.title)));
const manualIds = new Set(MANUAL_MOVIES.map((m) => m.id));
const isNew = (m: { id: string; title: string }) => !manualNames.has(norm(m.title)) && !manualIds.has(m.id);

/** Array yang isinya dihitung ulang otomatis saat tanggal (Jakarta) berganti, jadi siklus bulan jalan sendiri tanpa restart server. */
function live<T>(build: () => T[]): T[] {
  let key = '';
  let cache: T[] = [];
  const cur = () => {
    const k = todayJakarta();
    if (k !== key) {
      key = k;
      cache = build();
    }
    return cache;
  };
  return new Proxy<T[]>([], {
    get(_t, p) {
      const a = cur();
      const v = Reflect.get(a, p, a);
      return typeof v === 'function' ? v.bind(a) : v;
    },
    has: (_t, p) => Reflect.has(cur(), p),
  });
}

/* Siklus bulanan: film rilis bulan lalu + bulan ini = sedang tayang (bisa dibeli); rilis bulan depan = segera tayang.
   Awal bulan berikutnya jendela bergeser sendiri: film "segera tayang" jadi film bulan ini, film bulan ini jadi bulan lalu. */
const ym = (d: string) => d.slice(0, 7);
function addMonth(key: string, n: number) {
  const [y, m] = key.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
}
function windows() {
  const cur = ym(todayJakarta());
  return { prev: addMonth(cur, -1), cur, next: addMonth(cur, 1) };
}

// Film dari daftar "segera tayang" yang bulannya sudah tiba perlu jadwal tayang: dibuat deterministik dari id supaya tiket tetap valid.
const SLOT_SETS = [
  ['10:15', '12:45', '15:15', '17:45', '20:15'],
  ['11:00', '13:30', '16:00', '18:30', '21:00'],
  ['10:30', '13:00', '15:30', '18:00', '20:30'],
  ['11:15', '14:00', '16:45', '19:30', '21:45'],
];
const ART_BY_GENRE: Record<string, Art> = { Aksi: 'iron', Horor: 'window', Animasi: 'sun', Anime: 'sun', Romansa: 'dusk', Komedi: 'sun' };
function toMovie(u: Upcoming): Movie | null {
  if (!u.poster) return null;
  const h = hash(u.id);
  return {
    id: u.id,
    title: u.title,
    titleLines: [u.title],
    genre: u.genre,
    year: u.year ?? (Number(u.releaseDate.slice(0, 4)) || 2026),
    duration: u.duration ?? 120,
    rating: u.rating ?? '13+',
    synopsis: u.synopsis,
    studio: u.studio ?? `Studio ${1 + (h % 11)}`,
    times: u.times?.length ? u.times : SLOT_SETS[h % SLOT_SETS.length],
    art: ART_BY_GENRE[u.genre] ?? 'dusk',
    poster: u.poster,
    tint: u.tint,
    focus: '50% 35%',
    tmdbId: u.tmdbId,
    releaseDate: u.releaseDate,
  };
}

/** Semua film non-manual yang pernah dikenal (tayang, arsip, dan yang tadinya segera tayang). */
let CATALOG: Movie[] | null = null;
function catalog(): Movie[] {
  if (CATALOG) return CATALOG;
  const ids = new Set<string>();
  const titles = new Set<string>();
  const out: Movie[] = [];
  for (const m of [...GEN.nowPlaying, ...GEN.archive, ...[...GEN.upcoming, ...MANUAL_UPCOMING].map(toMovie)]) {
    if (!m || !isNew(m) || ids.has(m.id) || titles.has(norm(m.title))) continue;
    ids.add(m.id);
    titles.add(norm(m.title));
    out.push(m);
  }
  return (CATALOG = out);
}

/** Film sedang tayang: rilis bulan lalu atau bulan ini (yang sudah rilis di depan), lalu daftar manual. */
export const MOVIES: Movie[] = live(() => {
  const w = windows();
  const today = todayJakarta();
  const inWin = catalog().filter((m) => !m.releaseDate || (ym(m.releaseDate) >= w.prev && ym(m.releaseDate) <= w.cur));
  const out = inWin.filter((m) => !m.releaseDate || m.releaseDate <= today).sort((a, b) => (b.releaseDate ?? '').localeCompare(a.releaseDate ?? ''));
  const later = inWin.filter((m) => m.releaseDate && m.releaseDate > today).sort((a, b) => a.releaseDate!.localeCompare(b.releaseDate!));
  return [...out, ...later, ...MANUAL_MOVIES];
});
/** true kalau ada film dari TMDB (dipakai untuk menampilkan atribusi yang diwajibkan TMDB). */
// false = teks atribusi TMDB di footer disembunyikan. Ubah ke `!!GEN.syncedAt && GEN.nowPlaying.length + GEN.upcoming.length > 0` untuk menampilkannya lagi.
export const TMDB_ACTIVE = false;

/** Semua film yang pernah ada tetap bisa dibuka (tiket lama), walau sudah keluar dari jendela bulan. */
export const getMovie = (id: string) => MOVIES.find((m) => m.id === id) ?? catalog().find((m) => m.id === id);

/* ---------- Tanggal (zona waktu Jakarta) ---------- */
export function todayJakarta(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
}
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const upcomingDates = (n = 4) => {
  const t = todayJakarta();
  return Array.from({ length: n }, (_, i) => addDays(t, i));
};
/** Tanggal tayang yang ditawarkan: mulai hari ini, atau mulai tanggal rilis kalau film belum rilis. */
export const showDates = (movie: { releaseDate?: string }, n = 4) => {
  const t = todayJakarta();
  const start = movie.releaseDate && movie.releaseDate > t ? movie.releaseDate : t;
  return Array.from({ length: n }, (_, i) => addDays(start, i));
};
export const startsAt = (date: string, time: string) =>
  new Date(`${date}T${time}:00+07:00`).getTime();

export function dateParts(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString('id-ID', { timeZone: 'UTC', ...o });
  return {
    weekday: f({ weekday: 'short' }),
    day: f({ day: 'numeric' }),
    month: f({ month: 'short' }),
    long: f({ weekday: 'long', day: 'numeric', month: 'long' }),
  };
}

export const PAYMENT_METHODS = ['QRIS', 'GoPay', 'ShopeePay', 'Virtual Account BCA', 'Kartu Kredit/Debit'];

export const rp = (n: number) => 'Rp' + n.toLocaleString('id-ID');
export const durationLabel = (m: number) => `${Math.floor(m / 60)}j ${m % 60}m`;

/* ---------- ID jadwal ---------- */
export const makeShowId = (movieId: string, date: string, time: string) =>
  `${movieId}_${date}_${time.replace(':', '')}`;

export type Show = {
  id: string;
  movie: Movie;
  date: string;
  time: string;
  startsAt: number;
};

export function parseShowId(id: string): Show | null {
  const m = /^([a-z0-9-]+)_(\d{4}-\d{2}-\d{2})_(\d{4})$/.exec(id);
  if (!m) return null;
  const movie = getMovie(m[1]);
  const time = `${m[3].slice(0, 2)}:${m[3].slice(2)}`;
  if (!movie || !movie.times.includes(time)) return null;
  if (movie.releaseDate && m[2] < movie.releaseDate) return null; // belum rilis
  const s = startsAt(m[2], time);
  if (Number.isNaN(s)) return null;
  return { id, movie, date: m[2], time, startsAt: s };
}

/** Beberapa jadwal terdekat yang belum mulai. */
export function nextShowings(movie: Movie, count = 3) {
  const out: { showId: string; date: string; time: string }[] = [];
  const now = Date.now();
  for (const date of showDates(movie, 4)) {
    for (const time of movie.times) {
      if (startsAt(date, time) > now) {
        out.push({ showId: makeShowId(movie.id, date, time), date, time });
        if (out.length >= count) return out;
      }
    }
  }
  return out;
}

/* ---------- Data demo: kursi yang sudah terisi ---------- */
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
/** Kursi "sudah dibeli orang lain" untuk keperluan demo (deterministik per jadwal). */
export function seedBooked(showId: string): string[] {
  const out: string[] = [];
  for (const r of ROWS) {
    for (let c = 1; c <= COLS; c++) {
      if (hash(showId + r + c) % 100 < 24) out.push(`${r}${c}`);
    }
  }
  return out;
}
/* ---------- Segera tayang ---------- */
// Data demo dari pemberitaan (Des 2026). Tanggal bisa berubah, cek ulang sebelum dipakai sungguhan.
export type Upcoming = {
  id: string;
  title: string;
  genre: string;
  /** YYYY-MM-DD (zona waktu Jakarta) */
  releaseDate: string;
  synopsis: string;
  /** Dua warna untuk poster ilustrasi saat berkas poster belum ada */
  tint: string;
  tint2: string;
  /** Opsional: awalan berkas poster di /public/posters (`${poster}-480.webp` dst.). Tanpa ini dipakai poster ilustrasi. */
  poster?: string;
  note?: string;
  tmdbId?: number;
  /** Dari sinkron TMDB: dipakai apa adanya begitu film masuk bulan berjalan, supaya jadwal tidak berubah. */
  year?: number;
  duration?: number;
  rating?: string;
  studio?: string;
  times?: string[];
};

const MANUAL_UPCOMING: Upcoming[] = [
  {
    id: 'avengers-doomsday',
    title: 'Avengers: Doomsday',
    genre: 'Aksi',
    releaseDate: '2026-12-16',
    synopsis:
      'Para pahlawan Marvel bersatu menghadapi ancaman baru dari Doctor Doom. Robert Downey Jr. kembali ke MCU, kali ini sebagai sang penjahat, di bawah arahan Anthony dan Joe Russo.',
    poster: '/posters/avengers-doomsday',
    tint: '#2f6a52',
    tint2: '#08140f',
    note: 'Jadwal Indonesia mengikuti pengumuman XXI, CGV, dan Cinépolis.',
  },
  {
    id: 'dune-part-three',
    title: 'Dune: Part Three',
    genre: 'Fiksi Ilmiah',
    releaseDate: '2026-12-18',
    synopsis:
      'Bab penutup trilogi Dune garapan Denis Villeneuve. Tayang di tanggal rilis yang sama dengan Avengers: Doomsday, sehingga akhir tahun ini jadi persaingan layar lebar yang ramai.',
    poster: '/posters/dune-part-three',
    tint: '#a4683c',
    tint2: '#24150a',
    note: 'Tanggal rilis global. Jadwal Indonesia menyusul.',
  },
  {
    id: 'angry-birds-3',
    title: 'The Angry Birds Movie 3',
    genre: 'Animasi',
    releaseDate: '2026-12-23',
    synopsis:
      'Red, Chuck, dan kawan-kawan kembali dalam petualangan baru yang penuh kekacauan, kali ini bersama generasi anak-anak mereka. Film animasi komedi ketiga dari waralaba Angry Birds, disutradarai John Rice.',
    poster: '/posters/angry-birds-3',
    tint: '#c8341f',
    tint2: '#2a0c08',
  },
  {
    id: 'jumanji-open-world',
    title: 'Jumanji: Open World',
    genre: 'Aksi',
    releaseDate: '2026-12-25',
    synopsis:
      'Kali ini bukan manusia yang masuk ke dalam gim, melainkan karakter gim yang keluar ke dunia nyata. Dwayne Johnson, Jack Black, Kevin Hart, dan Karen Gillan kembali di film penutup trilogi reboot garapan Jake Kasdan.',
    poster: '/posters/jumanji-open-world',
    tint: '#a07838',
    tint2: '#1a1408',
    note: 'Tanggal rilis global. Jadwal Indonesia menyusul.',
  },
];

/** Segera tayang: film yang rilis bulan depan (daftar manual + hasil sinkron), tanpa judul yang sudah ada di daftar tayang. */
export const UPCOMING: Upcoming[] = live(() => {
  const next = windows().next;
  const playing = new Set(MOVIES.map((m) => norm(m.title)));
  const seen = new Set<string>();
  return [...MANUAL_UPCOMING, ...GEN.upcoming].filter((u) => {
    if (ym(u.releaseDate) !== next || playing.has(norm(u.title)) || seen.has(u.id) || seen.has(norm(u.title))) return false;
    seen.add(u.id);
    seen.add(norm(u.title));
    return true;
  });
});

export const getUpcoming = (id: string) => UPCOMING.find((u) => u.id === id);

/** Selisih hari dari hari ini (Jakarta) ke tanggal rilis. Negatif = sudah lewat. */
export function daysUntil(date: string): number {
  const a = new Date(`${todayJakarta()}T00:00:00Z`).getTime();
  const b = new Date(`${date}T00:00:00Z`).getTime();
  return Math.round((b - a) / 86400000);
}

export function releaseLabel(date: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('id-ID', { timeZone: 'UTC', ...o });
  return { long: f({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), day: f({ day: 'numeric' }), month: f({ month: 'short' }), short: f({ day: 'numeric', month: 'short' }) };
}

export function untilLabel(date: string) {
  const n = daysUntil(date);
  return n < 0 ? 'Sudah tayang' : n === 0 ? 'Tayang hari ini' : n === 1 ? 'Besok' : `${n} hari lagi`;
}

/** Semua poster (sedang tayang + segera tayang), dipakai sebagai latar halaman masuk dan daftar. */
export const wallPosters = (): string[] => [
  ...MOVIES.map((m) => m.poster),
  ...UPCOMING.filter((u) => u.poster).map((u) => u.poster as string),
];

/* ---------- Alamat gambar ---------- */
// Poster lokal  : '/posters/slug'              -> /posters/slug-480.webp, -bg.webp, dst.
// Poster TMDB   : 'tmdb:/poster.jpg|/bd.jpg'   -> https://image.tmdb.org/t/p/...
const TMDB_IMG = 'https://image.tmdb.org/t/p';
const tmdbPaths = (p: string) => {
  const [poster, backdrop] = p.slice(5).split('|');
  return { poster, backdrop: backdrop || null };
};
export const posterSrc = (p: string, size: 240 | 480 | 800 = 480) =>
  p.startsWith('tmdb:') ? `${TMDB_IMG}/${{ 240: 'w342', 480: 'w500', 800: 'w780' }[size]}${tmdbPaths(p).poster}` : `${p}-${size}.webp`;
export const posterSrcSet = (p: string) =>
  p.startsWith('tmdb:')
    ? `${posterSrc(p, 240)} 342w, ${posterSrc(p, 480)} 500w, ${posterSrc(p, 800)} 780w`
    : `${p}-240.webp 240w, ${p}-480.webp 480w, ${p}-800.webp 800w`;
/** Gambar latar lebar (banner, halaman film). */
export const bgSrc = (p: string) => {
  if (!p.startsWith('tmdb:')) return `${p}-bg.webp`;
  const t = tmdbPaths(p);
  return t.backdrop ? `${TMDB_IMG}/w1280${t.backdrop}` : `${TMDB_IMG}/w780${t.poster}`;
};
/** Gambar untuk layar 3D: urutan dari kecil (cepat tampil) ke besar (tajam). Poster dipakai hanya bila tidak ada gambar lebar. */
export const screenSrcs = (p: string): string[] => {
  if (!p.startsWith('tmdb:')) return [`${p}-bg.webp`];
  const t = tmdbPaths(p);
  return t.backdrop ? [`${TMDB_IMG}/w1280${t.backdrop}`, `${TMDB_IMG}/original${t.backdrop}`] : [`${TMDB_IMG}/w780${t.poster}`];
};