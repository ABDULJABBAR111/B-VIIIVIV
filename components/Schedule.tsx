'use client';

import { useState } from 'react';
import Link from 'next/link';

export type Day = {
  date: string;
  weekday: string;
  day: string;
  slots: { time: string; showId: string; past: boolean }[];
};

export default function Schedule({ days, studio, fromPrice }: { days: Day[]; studio: string; fromPrice: string }) {
  const firstOpen = Math.max(0, days.findIndex((d) => d.slots.some((s) => !s.past)));
  const [i, setI] = useState(firstOpen);
  const cur = days[i];

  return (
    <div>
      <div className="days" role="tablist" aria-label="Pilih tanggal">
        {days.map((d, idx) => (
          <button key={d.date} role="tab" aria-selected={idx === i} className={`day${idx === i ? ' on' : ''}`} onClick={() => setI(idx)}>
            <span>{d.weekday}</span>
            <b>{d.day}</b>
          </button>
        ))}
      </div>
      <div className="slots">
        {cur.slots.map((s) =>
          s.past ? (
            <div key={s.showId} className="slot past" aria-disabled="true">
              <b>{s.time}</b>
              <small>Sudah lewat</small>
            </div>
          ) : (
            <Link key={s.showId} href={`/show/${s.showId}`} className="slot">
              <b>{s.time}</b>
              <small>{studio}</small>
              <small>mulai {fromPrice}</small>
            </Link>
          ),
        )}
      </div>
    </div>
  );
}
