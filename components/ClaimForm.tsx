'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Menambahkan tiket lama (dipesan sebelum punya akun) ke akun ini, dengan kode booking + nomor WhatsApp pemesan. */
export default function ClaimForm() {
  const router = useRouter();
  const [code, setCode] = useState('');
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch('/api/account/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, phone }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) setMsg({ ok: false, t: d.error ?? 'Gagal menambahkan tiket.' });
      else {
        setMsg({ ok: true, t: 'Tiket berhasil ditambahkan.' });
        setCode('');
        setPhone('');
        router.refresh();
      }
    } catch {
      setMsg({ ok: false, t: 'Koneksi bermasalah, coba lagi.' });
    }
    setBusy(false);
  }

  return (
    <form className="ac-claim" onSubmit={submit}>
      <div className="ac-claim-f">
        <div className="au-field">
          <label htmlFor="cl-code">Kode booking</label>
          <input id="cl-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} required placeholder="mis. HCTQJQ" autoCapitalize="characters" />
        </div>
        <div className="au-field">
          <label htmlFor="cl-phone">Nomor WhatsApp saat memesan</label>
          <input id="cl-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required placeholder="08xxxxxxxxxx" />
        </div>
        <button className="au-submit" type="submit" disabled={busy}>{busy ? 'Memeriksa…' : 'Tambahkan'}</button>
      </div>
      {msg && <p className={msg.ok ? 'ac-ok' : 'au-err'} role="status">{msg.t}</p>}
    </form>
  );
}
