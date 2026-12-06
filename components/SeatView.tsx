'use client';

import { useEffect, useRef, useState } from 'react';
import { screenSrcs, type Art } from '@/lib/data';
import type { Cinema } from '@/lib/cinema3d';

type Props = {
  seat: string | null;
  /** kursi yang sudah terisi/ditahan (tampil sebagai penonton) */
  taken: Set<string>;
  art: Art;
  title: string;
  /** awalan poster film (dipakai untuk gambar di layar 3D) */
  poster: string;
};

/** Pandangan 3D (WebGL) yang mengisi penuh elemen induknya. Induk harus punya ukuran (mis. position: absolute; inset: 0). */
export default function SeatView({ seat, taken, art, title, poster }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const cinema = useRef<Cinema | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');

  const seatRef = useRef(seat);
  const takenRef = useRef(taken);
  seatRef.current = seat;
  takenRef.current = taken;

  // adegan dibuat sekali; three.js dimuat lazy supaya halaman lain tidak membawanya
  useEffect(() => {
    const el = wrap.current;
    const c = cv.current;
    if (!el || !c) return;
    let dead = false;
    let ro: ResizeObserver | null = null;
    setState('loading');

    import('@/lib/cinema3d')
      .then((m) => {
        if (dead) return;
        const size = () => [Math.max(240, el.clientWidth), Math.max(240, el.clientHeight)] as const;
        const [w, h] = size();
        const inst = m.createCinema(c, { art, title, width: w, height: h, images: screenSrcs(poster) });
        cinema.current = inst;
        inst.setTaken(takenRef.current);
        inst.setSeat(seatRef.current);
        ro = new ResizeObserver(() => inst.resize(...size()));
        ro.observe(el);
        setState('ready');
      })
      .catch(() => !dead && setState('failed'));

    return () => {
      dead = true;
      ro?.disconnect();
      cinema.current?.dispose();
      cinema.current = null;
    };
  }, [art, title, poster]);

  useEffect(() => {
    cinema.current?.setSeat(seat);
  }, [seat]);

  useEffect(() => {
    cinema.current?.setTaken(taken);
  }, [taken]);

  return (
    <div className="sv-fill" ref={wrap}>
      <canvas ref={cv} role="img" aria-label={seat ? `Simulasi 3D pandangan ke layar dari kursi ${seat}` : 'Simulasi 3D pandangan ke layar'} />
      {state === 'loading' && <div className="sv-msg">Memuat pandangan 3D…</div>}
      {state === 'failed' && <div className="sv-msg">Browser ini tidak mendukung WebGL, pandangan 3D tidak tersedia.</div>}
    </div>
  );
}