import {
  COLS, DOORS, G, HEIGHT, LAST_ROW_BOTTOM, ROWS, SCREEN_Y, WIDTH,
  SIDE_X, aisleX, routeFor, seatX, seatY, tierOf,
} from '@/lib/layout';
import { rp } from '@/lib/data';

type Props = {
  mode: 'select' | 'route';
  booked?: Set<string>;
  held?: Set<string>;
  selected?: string[];
  onToggle?: (id: string) => void;
  onHover?: (id: string | null) => void;
  /** mode rute: semua kursi milik pembeli + satu kursi yang dituju */
  mine?: string[];
  target?: string;
  loading?: boolean;
};

export default function SeatMap({
  mode, booked, held, selected = [], onToggle, onHover, mine = [], target, loading,
}: Props) {
  const route = mode === 'route' && target ? routeFor(target) : null;
  const row = route && target ? target[0] : null;
  const a0 = aisleX(0);
  const a1 = aisleX(1);

  return (
    <svg
      className={`seatmap${loading ? ' loading' : ''}`}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="group"
      aria-label="Denah kursi studio"
    >
      <defs>
        <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f1e9d9" stopOpacity=".13" />
          <stop offset="1" stopColor="#f1e9d9" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* layar + berkas cahaya */}
      <polygon points={`70,${SCREEN_Y} ${WIDTH - 70},${SCREEN_Y} ${WIDTH - 10},${LAST_ROW_BOTTOM} 10,${LAST_ROW_BOTTOM}`} fill="url(#cone)" />
      <path className="screen-glow" d={`M78,${SCREEN_Y} Q${WIDTH / 2},${SCREEN_Y - 24} ${WIDTH - 78},${SCREEN_Y}`} />
      <path className="screen-line" d={`M78,${SCREEN_Y} Q${WIDTH / 2},${SCREEN_Y - 24} ${WIDTH - 78},${SCREEN_Y}`} />
      <text className="map-text" x={WIDTH / 2} y={SCREEN_Y + 30}>LAYAR</text>

      {/* lampu lorong */}
      {ROWS.map((r) =>
        [a0, a1].map((x) => (
          <rect key={`${r}${x}`} className="aisle-light" x={x - 1} y={seatY(r) + G.SEAT / 2 - 4} width="2" height="8" rx="1" />
        )),
      )}

      {/* sorot baris tujuan (mode rute) */}
      {row && (
        <rect className="row-band" x={SIDE_X.kiri - 8} y={seatY(row) - 4} width={SIDE_X.kanan - SIDE_X.kiri + 16} height={G.SEAT + 8} rx="10" />
      )}

      {/* label baris */}
      {ROWS.map((r) => (
        <g key={r}>
          <text className={`row-lbl${row === r ? ' hl' : ''}`} x={G.X0 - 26} y={seatY(r) + G.SEAT / 2}>{r}</text>
          <text className={`row-lbl${row === r ? ' hl' : ''}`} x={WIDTH - G.X0 + 26 + 0} y={seatY(r) + G.SEAT / 2}>{r}</text>
        </g>
      ))}

      {/* kursi */}
      {ROWS.flatMap((r) =>
        Array.from({ length: COLS }, (_, i) => {
          const c = i + 1;
          const id = `${r}${c}`;
          const tier = tierOf(r);
          const x = seatX(c);
          const y = seatY(r);

          let state = '';
          let interactive = false;
          let label = `Kursi ${id}, ${tier.label}, ${rp(tier.price)}`;
          let showNum = false;

          if (mode === 'select') {
            if (booked?.has(id)) { state = 'booked'; label += ', sudah terisi'; }
            else if (held?.has(id)) { state = 'held'; label += ', sedang ditahan'; }
            else { interactive = true; if (selected.includes(id)) { state = 'sel'; showNum = true; } }
          } else {
            if (id === target) { state = 'target'; showNum = true; }
            else if (mine.includes(id)) { state = 'mine'; showNum = true; }
            else state = 'dim';
          }

          return (
            <g
              key={id}
              className={`seat t-${tier.key} ${state}`}
              role={mode === 'select' ? 'button' : undefined}
              tabIndex={interactive ? 0 : -1}
              aria-label={label}
              aria-pressed={mode === 'select' ? state === 'sel' : undefined}
              aria-disabled={mode === 'select' && !interactive ? true : undefined}
              onClick={interactive ? () => onToggle?.(id) : undefined}
              onKeyDown={interactive ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle?.(id); } } : undefined}
              onMouseEnter={onHover ? () => onHover(id) : undefined}
              onMouseLeave={onHover ? () => onHover(null) : undefined}
              onFocus={onHover ? () => onHover(id) : undefined}
              onBlur={onHover ? () => onHover(null) : undefined}
            >
              <rect className="base" x={x} y={y} width={G.SEAT} height={G.SEAT} rx="7" />
              <rect className="back" x={x + 4} y={y + 3} width={G.SEAT - 8} height="5" rx="2.5" />
              {state === 'booked' && (
                <path className="cross" d={`M${x + 9},${y + 11} L${x + G.SEAT - 9},${y + G.SEAT - 7} M${x + G.SEAT - 9},${y + 11} L${x + 9},${y + G.SEAT - 7}`} />
              )}
              {showNum && (
                <text className="num" x={x + G.SEAT / 2} y={y + G.SEAT / 2 + 5}>{c}</text>
              )}
            </g>
          );
        }),
      )}

      {/* rute dari pintu ke kursi */}
      {route && (
        <g key={target} pointerEvents="none">
          <path className="route-ghost" d={route.d} />
          <path className="route-line" pathLength={100} d={route.d} />
          <circle className="route-dot" r="6">
            <animateMotion dur="2.8s" begin="0.3s" fill="freeze" path={route.d} calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" />
          </circle>
          <circle className="pulse" cx={route.cx} cy={route.cy} r={G.SEAT / 2 + 3} />
        </g>
      )}

      {/* pintu masuk & keluar, di pinggir kiri dan kanan layar */}
      {([DOORS.kiri, DOORS.kanan] as const).map((d) => {
        const used = !!route && d === DOORS[route.side];
        return (
          <g key={d.x}>
            <rect className={`door${used ? ' on' : ''}`} x={d.x - 26} y={d.y - 13} width="52" height="26" rx="3" />
            <text className={`door-text${used ? ' on' : ''}`} x={d.x} y={d.y + 1}>{used ? 'MASUK' : 'PINTU'}</text>
          </g>
        );
      })}
    </svg>
  );
}