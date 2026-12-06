'use client';

import { useEffect, useMemo } from 'react';
import SeatView from './SeatView';
import { priceOf, seatCol, tierOf } from '@/lib/layout';
import { rp, type Art } from '@/lib/data';
import { viewLabel, viewStats } from '@/lib/room';

type Props = {
  seat: string;
  booked: Set<string>;
  held: Set<string>;
  art: Art;
  title: string;
  poster: string;
  selected: string[];
  onClose: () => void;
  onBook: () => void;
};

const m1 = (n: number) => n.toFixed(1).replace('.', ',');

export default function SeatPreview({ seat, booked, held, art, title, poster, selected, onClose, onBook }: Props) {
  const taken = useMemo(() => new Set([...booked, ...held]), [booked, held]);
  const st = viewStats(seat);
  const tier = tierOf(seat[0]);
  const total = (selected.includes(seat) ? selected : [...selected, seat]).reduce((t, s) => t + priceOf(s), 0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="pv" role="dialog" aria-modal="true" aria-label={`Pandangan dari kursi ${seat}`}>
      <SeatView seat={seat} taken={taken} art={art} title={title} poster={poster} />

      <div className="pv-top">
        <button className="sp-icon pv-back" onClick={onClose} aria-label="Kembali ke denah">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="pv-pill"><i />Pandangan dari {seat}</span>
        <span className="pv-drag">Geser untuk melihat sekeliling</span>
      </div>

      <div className="pv-sheet">
        <div className="pv-handle" />
        <div className="pv-head">
          <span className="pv-eyebrow">{viewLabel(seat)}</span>
          <h2>Baris {seat[0]}, Kursi {seatCol(seat)}</h2>
          <p>
            {tier.label} · {rp(priceOf(seat))} · {m1(st.dist)} m ke layar · {Math.round(st.fov)}°
            {st.side === 'tengah' ? ' · tepat di tengah' : ` · ${m1(st.offset)} m ${st.side}`}
          </p>
        </div>
        <div className="pv-actions">
          <button className="pv-btn" onClick={onClose}>Ganti kursi</button>
          <button className="pv-btn primary" onClick={onBook}>Pesan · {rp(total)}</button>
        </div>
      </div>
    </div>
  );
}