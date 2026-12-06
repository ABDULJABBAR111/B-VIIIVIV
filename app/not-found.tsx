import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap" style={{ padding: '96px 0' }}>
      <div className="panel">
        <p className="eyebrow">404</p>
        <h2 style={{ marginTop: 10 }}>Halaman tidak ditemukan</h2>
        <p>Jadwal atau tiket yang Anda cari tidak ada.</p>
        <Link href="/" className="btn btn-ember">
          Kembali ke beranda
        </Link>
      </div>
    </div>
  );
}
