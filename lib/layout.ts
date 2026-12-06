// Denah studio, harga, dan perhitungan rute. Aman dipakai di server maupun client.

export const ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;
export const COLS = 14;
/** Lorong berada setelah kolom ke-4 dan ke-10 (bagian 4 | 6 | 4). */
export const AISLES_AFTER = [4, 10] as const;
export const MAX_SEATS = 6;
export const HOLD_SECONDS = 300;

export type TierKey = 'standar' | 'recliner';
export type Tier = { key: TierKey; label: string; price: number; rows: string };

export const TIERS: Tier[] = [
  { key: 'standar', label: 'Standar', price: 45000, rows: 'A–H' },
  { key: 'recliner', label: 'Recliner', price: 65000, rows: 'I–J' },
];

export function tierOf(row: string): Tier {
  const i = (ROWS as readonly string[]).indexOf(row);
  return i >= 8 ? TIERS[1] : TIERS[0];
}

export const isValidSeat = (id: string) => /^[A-J](?:[1-9]|1[0-4])$/.test(id);
export const priceOf = (id: string) => tierOf(id[0]).price;
export const seatCol = (id: string) => Number(id.slice(1));

export function sortSeats(seats: string[]) {
  return [...seats].sort((a, b) =>
    a[0] === b[0] ? seatCol(a) - seatCol(b) : a[0].localeCompare(b[0]),
  );
}

/* ---------- Geometri SVG ---------- */
export const G = { SEAT: 26, GAP: 6, AISLE: 30, X0: 56, Y0: 128, RH: 34 };
const STEP = G.SEAT + G.GAP;

export const seatX = (col: number) =>
  G.X0 + (col - 1) * STEP + AISLES_AFTER.filter((a) => col > a).length * G.AISLE;
export const seatY = (row: string) =>
  G.Y0 + (ROWS as readonly string[]).indexOf(row) * G.RH;

export const WIDTH = seatX(COLS) + G.SEAT + G.X0;
export const aisleX = (i: 0 | 1) => {
  const a = AISLES_AFTER[i];
  return (seatX(a) + G.SEAT + seatX(a + 1)) / 2;
};
export const LAST_ROW_BOTTOM = G.Y0 + (ROWS.length - 1) * G.RH + G.SEAT;
export const HEIGHT = LAST_ROW_BOTTOM + 30;

/** Garis layar pada denah. */
export const SCREEN_Y = 78;
/** Pintu masuk & keluar ada di dinding samping kiri dan kanan, di dekat baris paling depan (A). */
export const DOOR_Y = G.Y0 - 10;
export const DOOR_W = 12;
export const DOOR_H = 50;
export const DOORS = {
  kiri: { x: 4 + DOOR_W / 2, y: DOOR_Y },
  kanan: { x: WIDTH - 4 - DOOR_W / 2, y: DOOR_Y },
} as const;
/** Lorong samping: jalur di antara label baris dan kursi paling pinggir. */
export const SIDE_X = { kiri: G.X0 - 12, kanan: WIDTH - G.X0 + 12 } as const;

/* ---------- Rute dari pintu ke kursi ---------- */
export type Route = {
  d: string;
  cx: number;
  cy: number;
  aisle: 0 | 1;
  aisleName: 'kiri' | 'kanan';
  side: 'kiri' | 'kanan';
  n: number;
  rowNo: number;
  steps: string[];
};

export function routeFor(seat: string): Route {
  const row = seat[0];
  const col = seatCol(seat);
  const rowNo = (ROWS as readonly string[]).indexOf(row) + 1;

  // pakai pintu di dinding samping terdekat: kolom 1-7 -> kiri, kolom 8-14 -> kanan
  const aisle: 0 | 1 = col <= 7 ? 0 : 1;
  const sideName = aisle === 0 ? 'kiri' : 'kanan';
  const n = aisle === 0 ? col : COLS - col + 1;

  const cx = seatX(col) + G.SEAT / 2;
  const cy = seatY(row) + G.SEAT / 2;
  const door = DOORS[sideName];
  const sx = SIDE_X[sideName];
  const inner = sideName === 'kiri' ? door.x + DOOR_W / 2 : door.x - DOOR_W / 2;
  const d = `M${inner},${door.y} L${sx},${door.y} L${sx},${cy} L${cx},${cy}`;

  const steps = [
    `Masuk lewat **pintu ${sideName}** di dinding samping studio (dekat baris A).`,
    `Susuri **lorong ${sideName}** di pinggir sampai **baris ${row}** (baris ke-${rowNo} dari layar).`,
    `Belok ke dalam deretan, kursi **${seat}** adalah kursi ke-${n} dari lorong ${sideName}.`,
  ];
  return { d, cx, cy, aisle, aisleName: sideName, side: sideName, n, rowNo, steps };
}