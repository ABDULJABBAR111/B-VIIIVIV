import { posterSrc, posterSrcSet, type Movie } from '@/lib/data';

type Props = {
  movie: Movie;
  /** Perkiraan lebar tampil poster, agar browser memilih ukuran berkas yang pas (hemat data di HP). */
  sizes?: string;
  /** true hanya untuk poster pertama di layar (dimuat paling dulu). */
  priority?: boolean;
};

/** Poster film dari berkas WebP di /public/posters (3 ukuran: 240, 480, 800 px). */
export default function Poster({ movie, sizes = '(max-width: 600px) 50vw, 240px', priority = false }: Props) {
  const p = movie.poster;
  return (
    <div className="poster" style={{ backgroundColor: movie.tint }}>
      <img
        src={posterSrc(p, 480)}
        srcSet={posterSrcSet(p)}
        sizes={sizes}
        width={480}
        height={720}
        alt={`Poster film ${movie.title}`}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        draggable={false}
      />
    </div>
  );
}