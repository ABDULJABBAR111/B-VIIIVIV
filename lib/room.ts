// Ukuran ruang studio (meter) + statistik pandangan. Tanpa dependensi three.js, aman dipakai di mana saja.
import { AISLES_AFTER, COLS, ROWS, seatCol } from './layout';

export const N = ROWS.length;
export const COL_STEP = 0.55;
export const AISLE_M = 0.9;
export const ROW_Z0 = 5.6;
export const ROW_STEP = 1.0;
export const RISE = 0.2;
export const HALF_W = 6.9;
export const CEIL = 8;
/** Dinding belakang tepat di belakang baris terakhir: kursi sampai ujung ruangan, tanpa lahan kosong. */
export const BACK_Z = ROW_Z0 + (N - 1) * ROW_STEP + 1.1;

/** Layar melengkung hampir selebar dinding depan. cy = tinggi titik tengah layar dari lantai. */
export const SCR = { w: 12.4, h: 6.4, cy: 3.7 };
/** Jari-jari lengkung layar (makin besar = makin datar). */
export const SCR_R = 24;
export const xm = (c: number) =>
  (c - 1) * COL_STEP +
  AISLES_AFTER.filter((a) => c > a).length * AISLE_M -
  ((COLS - 1) * COL_STEP + AISLES_AFTER.length * AISLE_M) / 2;
export const zOf = (i: number) => ROW_Z0 + i * ROW_STEP;
export const eOf = (i: number) => i * RISE;
/** Pintu masuk & keluar ada di dinding samping kiri dan kanan, di dekat baris paling depan (A), tidak menempel layar. */
export const DOOR_Z = ROW_Z0 - 1;
export const rowIdx = (seat: string) => (ROWS as readonly string[]).indexOf(seat[0]);
export const AISLE_XS = AISLES_AFTER.map((a) => (xm(a) + xm(a + 1)) / 2);
export const floorE = (z: number) => Math.max(0, Math.min(eOf(N - 1), ((z - ROW_Z0) / ROW_STEP) * RISE));

/** Jarak ke layar, sudut pandang layar, dan posisi kiri/kanan dari tengah. */
export function viewStats(seat: string) {
  const x = xm(seatCol(seat));
  const dist = Math.hypot(zOf(rowIdx(seat)), x);
  const fov = (2 * Math.atan(SCR.w / 2 / dist) * 180) / Math.PI;
  const side: 'kiri' | 'kanan' | 'tengah' = x < -0.15 ? 'kiri' : x > 0.15 ? 'kanan' : 'tengah';
  return { dist, fov, offset: Math.abs(x), side };
}

export function viewLabel(seat: string) {
  const i = rowIdx(seat);
  return i < 3 ? 'Dekat layar' : i < 7 ? 'Posisi terbaik' : 'Pandangan penuh';
}