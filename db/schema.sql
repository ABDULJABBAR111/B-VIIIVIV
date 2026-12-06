-- Opsional: store.ts membuat tabel ini otomatis saat pertama dipakai.
-- Jalankan manual (mis. di SQL Editor Supabase/Neon) kalau lebih suka.
create table if not exists holds (
  id text primary key,
  show_id text not null,
  seats jsonb not null,
  expires_at bigint not null
);
create index if not exists holds_show_idx on holds (show_id);

create table if not exists bookings (
  code text primary key,
  show_id text not null,
  seats jsonb not null,
  name text not null,
  phone text not null,
  method text not null,
  total integer not null,
  created_at bigint not null
);
create index if not exists bookings_show_idx on bookings (show_id);

-- Supabase: tutup akses lewat API publik (anon key). Koneksi aplikasi memakai role postgres, jadi tidak terpengaruh.
alter table holds enable row level security;
alter table bookings enable row level security;
