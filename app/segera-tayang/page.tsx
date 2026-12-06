import Link from 'next/link';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import ComingPoster from '@/components/ComingPoster';
import RemindButton from '@/components/RemindButton';
import { UPCOMING, daysUntil, releaseLabel, untilLabel } from '@/lib/data';

export const metadata: Metadata = { title: 'Segera tayang — VIIIVIV' };
export const dynamic = 'force-dynamic';

export default function ComingSoonPage() {
  const list = [...UPCOMING].filter((u) => daysUntil(u.releaseDate) >= 0).sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const [feat, ...rest] = list;

  return (
    <div className="cs-page">
      <div className="wrap cs-head">
        <span className="eyebrow">Segera tayang</span>
        <h1>Film yang ditunggu.</h1>
        <p>Catat tanggalnya, tandai yang paling Anda tunggu, dan pesan tiket begitu jadwalnya dibuka.</p>
      </div>

      {!feat ? (
        <div className="wrap" style={{ paddingBottom: 96 }}>
          <div className="panel">
            <h2>Belum ada film yang akan datang</h2>
            <p>Lihat film yang sedang tayang sekarang.</p>
            <Link href="/#film" className="btn btn-ember">Lihat film</Link>
          </div>
        </div>
      ) : (
        <>
          <section className="wrap cs-feat" style={{ '--c1': feat.tint, '--c2': feat.tint2 } as CSSProperties} aria-label="Rilis terdekat">
            <Link href={`/segera-tayang/${feat.id}`} className="cs-feat-poster" aria-label={`Detail ${feat.title}`}>
              <ComingPoster film={feat} badge={false} />
            </Link>
            <div className="cs-feat-copy">
              <span className="cs-chip">Rilis terdekat</span>
              <h2><Link href={`/segera-tayang/${feat.id}`}>{feat.title}</Link></h2>
              <div className="meta"><span>{feat.genre}</span><span>{releaseLabel(feat.releaseDate).long}</span></div>
              <p>{feat.synopsis}</p>
              <div className="cs-count"><b>{untilLabel(feat.releaseDate)}</b><small>menuju tayang</small></div>
              <div className="cs-actions">
                <Link href={`/segera-tayang/${feat.id}`} className="btn btn-ember">Lihat detail</Link>
                <RemindButton id={feat.id} title={feat.title} date={feat.releaseDate} />
              </div>
              {feat.note && <p className="cs-note">{feat.note}</p>}
            </div>
          </section>

          {rest.length > 0 && (
            <section className="wrap cs-grid-wrap" aria-label="Film lainnya">
              <div className="hm-head"><h2>Menyusul</h2><span className="hm-count">{rest.length} film</span></div>
              <div className="cs-grid">
                {rest.map((u) => (
                  <article key={u.id} className="cs-card">
                    <Link href={`/segera-tayang/${u.id}`} className="poster-link" aria-label={`Detail ${u.title}`}>
                      <ComingPoster film={u} />
                    </Link>
                    <h3><Link href={`/segera-tayang/${u.id}`}>{u.title}</Link></h3>
                    <p>{u.genre} · {releaseLabel(u.releaseDate).short}</p>
                    <small className="cs-until">{untilLabel(u.releaseDate)}</small>
                    <RemindButton id={u.id} title={u.title} date={u.releaseDate} />
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
