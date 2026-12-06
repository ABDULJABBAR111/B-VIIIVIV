import type { Art } from '@/lib/data';

// Latar lebar (16:7) untuk banner beranda, digambar dengan SVG (tanpa gambar eksternal).
// Subjek diletakkan sedikit di kanan tengah supaya teks di kiri tetap terbaca,
// dan tetap terlihat saat banner dipotong menjadi potret di HP.

const STARS: [number, number, number][] = [
  [90, 70, 2], [260, 150, 1.5], [430, 60, 1.8], [520, 210, 1.2], [700, 90, 2], [1010, 40, 1.5],
  [1180, 70, 1.6], [1240, 250, 1.2], [1330, 160, 2], [1450, 80, 1.4], [1520, 230, 1.8], [60, 260, 1.5],
];

function Stars({ color = '#f4e6c8' }: { color?: string }) {
  return (
    <>
      {STARS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={0.5 + (i % 3) * 0.2} />
      ))}
    </>
  );
}

function Scene({ art }: { art: Art }) {
  switch (art) {
    case 'sun':
      return (
        <>
          <defs>
            <linearGradient id="bd-sun-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#061820" />
              <stop offset=".7" stopColor="#0f3a44" />
              <stop offset="1" stopColor="#164f57" />
            </linearGradient>
            <radialGradient id="bd-sun-glow">
              <stop offset="0" stopColor="#f2a13b" stopOpacity=".55" />
              <stop offset="1" stopColor="#f2a13b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="700" fill="url(#bd-sun-sky)" />
          <Stars />
          <circle cx="920" cy="330" r="430" fill="url(#bd-sun-glow)" />
          <circle cx="920" cy="330" r="215" fill="#f4a63d" />
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x="690" y={372 + i * 24} width="460" height={3 + i * 3.2} fill="#0f3d47" />
          ))}
          <rect y="480" width="1600" height="220" fill="#06171c" />
          <rect y="480" width="1600" height="2" fill="#f4a63d" opacity=".55" />
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={920 - (230 - i * 36)} y={500 + i * 26} width={(230 - i * 36) * 2} height="3" fill="#f4a63d" opacity={0.7 - i * 0.1} />
          ))}
        </>
      );
    case 'fog':
      return (
        <>
          <defs>
            <linearGradient id="bd-fog-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e4e8dc" />
              <stop offset="1" stopColor="#aab4a5" />
            </linearGradient>
            <radialGradient id="bd-fog-lamp">
              <stop offset="0" stopColor="#ffd98a" stopOpacity=".9" />
              <stop offset="1" stopColor="#ffd98a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="700" fill="url(#bd-fog-sky)" />
          <circle cx="1180" cy="190" r="72" fill="#f4f6ef" />
          <path d="M0 420 Q200 330 420 400 T820 380 T1220 400 T1600 360 L1600 700 L0 700Z" fill="#a3ae9f" />
          <path d="M0 480 Q260 400 520 470 T1040 450 T1600 440 L1600 700 L0 700Z" fill="#6f7f74" />
          <rect y="455" width="1600" height="50" fill="#dfe3d6" opacity=".45" />
          <rect x="888" y="330" width="28" height="190" fill="#2d3a34" />
          <rect x="880" y="318" width="44" height="14" fill="#2d3a34" />
          <circle cx="902" cy="306" r="60" fill="url(#bd-fog-lamp)" />
          <circle cx="902" cy="306" r="9" fill="#ffd98a" />
          <path d="M0 565 Q300 505 640 555 T1280 545 T1600 525 L1600 700 L0 700Z" fill="#2d3a34" />
          <rect y="585" width="1600" height="30" fill="#dfe3d6" opacity=".25" />
        </>
      );
    case 'dusk':
      return (
        <>
          <defs>
            <linearGradient id="bd-dusk-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6e2540" />
              <stop offset="1" stopColor="#e27a4c" />
            </linearGradient>
            <linearGradient id="bd-dusk-sea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#a33f2b" />
              <stop offset="1" stopColor="#3f150f" />
            </linearGradient>
          </defs>
          <rect width="1600" height="700" fill="url(#bd-dusk-sky)" />
          <path d="M690 480 A230 230 0 0 1 1150 480Z" fill="#f8dfb0" />
          <rect y="480" width="1600" height="220" fill="url(#bd-dusk-sea)" />
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={920 - (230 - i * 24)} y={496 + i * 24} width={(230 - i * 24) * 2} height="3" fill="#f8dfb0" opacity={0.8 - i * 0.09} />
          ))}
          <rect x="1170" y="436" width="430" height="9" fill="#3a130c" />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={1186 + i * 48} y="444" width="8" height="84" fill="#3a130c" />
          ))}
        </>
      );
    case 'iron':
      return (
        <>
          <defs>
            <radialGradient id="bd-iron-glow">
              <stop offset="0" stopColor="#e4472a" stopOpacity=".38" />
              <stop offset="1" stopColor="#e4472a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="700" fill="#0e0e10" />
          {Array.from({ length: 14 }, (_, i) => (
            <line key={i} x1={i * 130 - 200} y1="700" x2={i * 130 + 200} y2="0" stroke="#1b1b20" strokeWidth="36" />
          ))}
          <circle cx="920" cy="360" r="420" fill="url(#bd-iron-glow)" />
          <path d="M790 330 L850 295 L990 295 L1050 330 L1060 700 L780 700Z" fill="#c93a22" />
          <rect x="905" y="262" width="30" height="36" fill="#7d2a1b" />
          <rect x="870" y="168" width="100" height="98" rx="10" fill="#e4472a" />
          <rect x="884" y="206" width="72" height="16" fill="#0e0e10" />
          <rect x="898" y="210" width="30" height="8" fill="#ffd36a" />
          <circle cx="920" cy="400" r="17" fill="#ffd36a" />
          <rect x="780" y="640" width="280" height="4" fill="#f1e9d9" opacity=".18" />
        </>
      );
    case 'window':
      return (
        <>
          <defs>
            <linearGradient id="bd-win-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#03050a" />
              <stop offset="1" stopColor="#101821" />
            </linearGradient>
            <radialGradient id="bd-win-glow">
              <stop offset="0" stopColor="#f2c14e" stopOpacity=".42" />
              <stop offset="1" stopColor="#f2c14e" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1600" height="700" fill="url(#bd-win-sky)" />
          <Stars color="#dfe6ee" />
          <circle cx="1250" cy="120" r="36" fill="#f2f4f7" opacity=".92" />
          <path d="M0 520 Q400 440 800 500 T1600 480 L1600 700 L0 700Z" fill="#111922" />
          <circle cx="920" cy="440" r="260" fill="url(#bd-win-glow)" />
          <polygon points="780,452 920,336 1060,452" fill="#030406" />
          <rect x="800" y="450" width="240" height="130" fill="#030406" />
          <rect x="903" y="396" width="34" height="42" fill="#f2c14e" />
          <rect x="919" y="396" width="2" height="42" fill="#030406" />
          <rect x="903" y="414" width="34" height="2" fill="#030406" />
          {([[620, 560, 70], [680, 580, 52], [1230, 575, 66], [1300, 560, 82]] as const).map(([x, y, h], i) => (
            <polygon key={i} points={`${x - 26},${y + 80} ${x},${y - h} ${x + 26},${y + 80}`} fill="#05070a" />
          ))}
        </>
      );
  }
}

export default function Backdrop({ art }: { art: Art }) {
  return (
    <svg viewBox="0 0 1600 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Scene art={art} />
    </svg>
  );
}