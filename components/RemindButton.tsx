'use client';

import { useEffect, useState } from 'react';

const KEY = 'bt_remind';
const read = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
};

/** Tombol "Ingatkan saya": menyimpan film yang ditandai di perangkat ini, dan bisa menambah tanggal rilis ke kalender. */
export default function RemindButton({ id, title, date, full = false }: { id: string; title: string; date: string; full?: boolean }) {
  const [on, setOn] = useState(false);

  useEffect(() => setOn(read().includes(id)), [id]);

  const toggle = () => {
    const cur = read();
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* penyimpanan dimatikan, abaikan */
    }
    setOn(next.includes(id));
  };

  const ics = () => {
    const d = date.replace(/-/g, '');
    const end = new Date(`${date}T00:00:00Z`);
    end.setUTCDate(end.getUTCDate() + 1);
    const e = end.toISOString().slice(0, 10).replace(/-/g, '');
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VIIIVIV//Segera tayang//ID', 'BEGIN:VEVENT', `UID:${id}@viiiviv`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${e}`, `SUMMARY:${title.replace(/[,;]/g, (c) => '\\' + c)} tayang di bioskop`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={`rm${full ? ' full' : ''}`}>
      <button type="button" className={`rm-btn${on ? ' on' : ''}`} aria-pressed={on} onClick={toggle}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
        </svg>
        {on ? 'Pengingat aktif' : 'Ingatkan saya'}
      </button>
      {full && (
        <button type="button" className="rm-link" onClick={ics}>
          Tambah ke kalender
        </button>
      )}
    </div>
  );
}
