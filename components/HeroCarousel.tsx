'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { bgSrc, posterSrc, posterSrcSet } from '@/lib/data';

export type Slide = {
  id: string;
  title: string;
  genre: string;
  year: number;
  rating: string;
  duration: string;
  synopsis: string;
  studio: string;
  poster: string;
  tint: string;
  focus: string;
  shows: { showId: string; time: string; day: string }[];
};

const AUTOPLAY_MS = 6500;

/**
 * Banner film. Di desktop: teks di kiri, poster tajam di kanan di atas latar buram.
 * Di HP: poster memenuhi banner. Geser (swipe) untuk pindah, panah di desktop, titik navigasi,
 * putar otomatis yang berhenti saat disorot mouse / fokus keyboard / tab disembunyikan.
 */
export default function HeroCarousel({ slides }: { slides: Slide[] }) {
  const n = slides.length;
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [seen, setSeen] = useState<number[]>([0]); // gambar baru dimuat untuk slide yang aktif dan tetangganya
  const start = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);

  const go = useCallback((k: number) => setI(((k % n) + n) % n), [n]);

  useEffect(() => {
    setSeen((prev) => {
      const add = [i, (i + 1) % n, (i - 1 + n) % n].filter((k) => !prev.includes(k));
      return add.length ? [...prev, ...add] : prev;
    });
  }, [i, n]);

  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % n), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n, paused, i]);

  useEffect(() => {
    const onVis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  if (!n) return null;

  return (
    <section
      className="hm-hero"
      aria-roledescription="carousel"
      aria-label="Film sedang tayang"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === 'mouse' && setPaused(false)}
      onFocusCapture={(e) => (e.target as HTMLElement).matches(':focus-visible') && setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={(e) => {
        swiped.current = false;
        start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const s = start.current;
        start.current = null;
        if (!s) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          swiped.current = true;
          go(i + (dx < 0 ? 1 : -1));
        }
      }}
      onPointerCancel={() => (start.current = null)}
      onClickCapture={(e) => {
        if (swiped.current) {
          e.preventDefault();
          e.stopPropagation();
          swiped.current = false;
        }
      }}
    >
      {slides.map((s, k) => {
        const mounted = seen.includes(k);
        return (
          <article
            key={s.id}
            className={`hm-slide${k === i ? ' on' : ''}`}
            style={{ '--tint': s.tint, '--focus': s.focus } as React.CSSProperties}
            aria-hidden={k !== i}
            aria-label={`${k + 1} dari ${n}`}
          >
            {mounted && (
              <>
                <div className="hm-bg"><img src={bgSrc(s.poster)} alt="" decoding="async" draggable={false} /></div>
                <div className="hm-pimg">
                  <img
                    src={posterSrc(s.poster, 480)}
                    srcSet={posterSrcSet(s.poster)}
                    sizes="(max-width: 860px) 100vw, 340px"
                    width={480}
                    height={720}
                    alt={`Poster film ${s.title}`}
                    loading="eager"
                    fetchPriority={k === 0 ? 'high' : 'auto'}
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </>
            )}
            <div className="hm-shade" />
            <div className="hm-copy">
              <span className="hm-kicker">Sedang tayang · {s.studio}</span>
              <h2 className="hm-title">{s.title}</h2>
              <div className="hm-meta">
                <span className="hm-age">{s.rating}</span>
                <span>{s.genre}</span>
                <span>{s.year}</span>
                <span>{s.duration}</span>
              </div>
              <p className="hm-syn">{s.synopsis}</p>
              <div className="hm-actions">
                <Link href={`/film/${s.id}`} className="btn btn-ember">Pesan tiket</Link>
                {s.shows.map((x) => (
                  <Link key={x.showId} href={`/show/${x.showId}`} prefetch={false} className="hm-st">
                    {x.time}
                    <small>{x.day}</small>
                  </Link>
                ))}
              </div>
            </div>
          </article>
        );
      })}

      {n > 1 && (
        <div className="hm-ctrl">
          <button type="button" className="hm-arrow" onClick={() => go(i - 1)} aria-label="Film sebelumnya">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <button type="button" className="hm-arrow" onClick={() => go(i + 1)} aria-label="Film berikutnya">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
          </button>
          <div className="hm-dots" role="tablist" aria-label="Pilih banner">
            {slides.map((s, k) => (
              <button key={s.id} type="button" role="tab" aria-selected={k === i} aria-label={`Banner ${s.title}`} className={k === i ? 'on' : ''} onClick={() => go(k)}>
                <i />
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}