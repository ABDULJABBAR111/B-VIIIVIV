// Pandangan 3D dari kursi (WebGL / three.js). Hanya dipakai di client (dimuat lewat dynamic import).
// Satuan = meter. Layar di z = 0 menghadap +z; baris kursi bertambah z ke belakang dan makin tinggi.
// Dinding depan: layar melengkung hampir selebar ruang. Pintu masuk & keluar di dinding samping kiri dan kanan.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { COLS, ROWS, isValidSeat, seatCol, tierOf } from './layout';
import type { Art } from './data';
import {
  N, ROW_Z0, ROW_STEP, HALF_W, CEIL, BACK_Z, SCR, SCR_R, DOOR_Z,
  xm, zOf, eOf, rowIdx, AISLE_XS, floorE,
} from './room';

export type Cinema = {
  setSeat(seat: string | null, instant?: boolean): void;
  setTaken(taken: Set<string>): void;
  resize(w: number, h: number): void;
  dispose(): void;
};
type Opts = { art: Art; title: string; width: number; height: number; /** Alamat gambar layar, urut dari kecil ke besar. */ images?: string[] };


const THEME: Record<Art, { glow: string; text: string }> = {
  sun: { glow: '#f2a13b', text: '#f4e6c8' },
  fog: { glow: '#dfe5d6', text: '#eef0e6' },
  dusk: { glow: '#f0a16a', text: '#fbe9c9' },
  iron: { glow: '#e4472a', text: '#f1e9d9' },
  window: { glow: '#f2c14e', text: '#e8e1d2' },
};
const TIER_HEX = { standar: '#8f1d21', recliner: '#661523' } as const;

/* ---------- Utilitas ---------- */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrapPi = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, repeat?: [number, number]) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const carpetTex = () =>
  canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#34181a';
    c.fillRect(0, 0, w, h);
    const r = rng('carpet');
    for (let i = 0; i < 9000; i++) {
      const v = r();
      c.fillStyle = v > 0.5 ? `rgba(120,50,45,${0.1 + r() * 0.15})` : `rgba(0,0,0,${0.15 + r() * 0.25})`;
      c.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
    c.strokeStyle = 'rgba(200,120,90,.07)';
    c.lineWidth = 2;
    for (let i = -h; i < w + h; i += 32) {
      c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke();
      c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke();
    }
  }, [10, 1]);

const wallTex = (rx: number) =>
  canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#0c0a09';
    c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) {
      const g = c.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, '#080606');
      g.addColorStop(0.5, '#141010');
      g.addColorStop(1, '#080606');
      c.fillStyle = g;
      c.fillRect(x, 0, 32, h);
    }
    const r = rng('wall');
    for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.25})`; c.fillRect(r() * w, r() * h, 1, 2); }
  }, [rx, 1]);

/** Panel akustik beralur (kayu gelap) untuk dinding depan dan belakang. */
const panelTex = (rx: number) =>
  canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#0d0a08';
    c.fillRect(0, 0, w, h);
    const slat = 16;
    for (let x = 0; x < w; x += slat) {
      const g = c.createLinearGradient(x, 0, x + slat, 0);
      g.addColorStop(0, '#080605');
      g.addColorStop(0.45, '#2a1d15');
      g.addColorStop(0.6, '#1c1310');
      g.addColorStop(1, '#070504');
      c.fillStyle = g;
      c.fillRect(x, 0, slat, h);
    }
    const r = rng('panel');
    for (let i = 0; i < 1800; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.3})`; c.fillRect(r() * w, r() * h, 1, 3); }
  }, [rx, 1]);

/** Plafon akustik: kotak 60 cm dengan alur gelap di tepinya. */
const ceilTex = (rx: number, ry: number) =>
  canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#1a1b20'; c.fillRect(0, 0, w, h);
    const r = rng('ceil');
    for (let i = 0; i < 1400; i++) { c.fillStyle = `rgba(0,0,0,${r() * 0.22})`; c.fillRect(r() * w, r() * h, 1, 1); }
    c.fillStyle = '#0a0a0c'; c.fillRect(0, 0, w, 3); c.fillRect(0, 0, 3, h);
    c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, 3, w, 1); c.fillRect(3, 0, 1, h);
  }, [rx, ry]);

/** Pendar bulat lembut untuk lampu dinding. */
const dotTex = () =>
  canvasTex(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  });

/** Kain tirai beludru berlipit vertikal. */
const curtainTex = (rep: number) =>
  canvasTex(256, 64, (c, w, h) => {
    for (let x = 0; x < w; x += 32) {
      const g = c.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, '#2a070c');
      g.addColorStop(0.5, '#5c1520');
      g.addColorStop(1, '#2a070c');
      c.fillStyle = g;
      c.fillRect(x, 0, 32, h);
    }
  }, [rep, 1]);

/** Papan petunjuk pintu: MASUK (kuning) di atas, KELUAR (hijau) di bawah. */
const signTex = () =>
  canvasTex(256, 128, (c, w, h) => {
    c.fillStyle = '#07150c'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#2c2410'; c.fillRect(0, 0, w, h / 2);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '700 44px system-ui, sans-serif';
    c.fillStyle = '#ffcf6a'; c.fillText('MASUK', w / 2, h * 0.27);
    c.fillStyle = '#5dffa0'; c.fillText('KELUAR', w / 2, h * 0.76);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(8, h / 2 - 1, w - 16, 2);
  });

/** Gradasi cahaya lembut (terang di bagian atas tekstur, memudar ke bawah dan ke sisi). Dipakai dengan blending additive. */
const glowTex = () =>
  canvasTex(64, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.34)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-in';
    const hg = c.createLinearGradient(0, 0, w, 0);
    hg.addColorStop(0, 'rgba(0,0,0,0)');
    hg.addColorStop(0.22, 'rgba(0,0,0,1)');
    hg.addColorStop(0.78, 'rgba(0,0,0,1)');
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = hg;
    c.fillRect(0, 0, w, h);
  });

/** Layar menampilkan gambar film (backdrop TMDB atau berkas lokal) dengan judul bersih di kiri bawah.
 *  Gambar kecil tampil dulu, lalu diganti versi resolusi tinggi begitu selesai dimuat. Kanvas 2560 px + mipmap + anisotropy supaya tajam. */
function filmScreen(title: string, glow: string, ratio: number, aniso: number) {
  const W = 2560;
  const H = Math.round(W / ratio);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, Math.max(1, aniso));
  let img: HTMLImageElement | null = null;
  let stop = false;
  tex.addEventListener('dispose', () => { stop = true; });

  function draw() {
    c.save();
    c.fillStyle = '#05060f';
    c.fillRect(0, 0, W, H);
    const wash = c.createRadialGradient(W / 2, H / 2, H * 0.1, W / 2, H / 2, W * 0.6);
    wash.addColorStop(0, glow);
    wash.addColorStop(1, '#05060f');
    c.globalAlpha = 0.35;
    c.fillStyle = wash;
    c.fillRect(0, 0, W, H);
    c.globalAlpha = 1;
    if (img) {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      const cover = Math.max(W / iw, H / ih);
      if (iw / ih > ratio * 0.7) {
        // gambar lebar: isi seluruh layar
        c.drawImage(img, (W - iw * cover) / 2, (H - ih * cover) / 2, iw * cover, ih * cover);
      } else {
        // poster tegak: latar buram + poster utuh di tengah
        c.filter = 'blur(48px) brightness(0.55)';
        c.drawImage(img, (W - iw * cover) / 2, (H - ih * cover) / 2, iw * cover, ih * cover);
        c.filter = 'none';
        const fit = Math.min(W / iw, H / ih);
        c.drawImage(img, (W - iw * fit) / 2, (H - ih * fit) / 2, iw * fit, ih * fit);
      }
    }
    // gradasi tipis di bawah + judul
    const g = c.createLinearGradient(0, H * 0.7, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = g;
    c.fillRect(0, H * 0.7, W, H * 0.3);
    let fs = H * 0.07;
    const maxW = W * 0.6;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    c.font = `600 ${fs}px "Fraunces Variable", Georgia, serif`;
    const mw = c.measureText(title).width;
    if (mw > maxW) {
      fs *= maxW / mw;
      c.font = `600 ${fs}px "Fraunces Variable", Georgia, serif`;
    }
    c.shadowColor = 'rgba(0,0,0,0.7)';
    c.shadowBlur = H * 0.02;
    c.fillStyle = '#ffffff';
    c.fillText(title, W * 0.07, H * 0.91);
    c.restore();
    tex.needsUpdate = true;
  }

  function load(urls: string[], done: () => void) {
    for (const u of urls) {
      const im = new Image();
      im.crossOrigin = 'anonymous'; // TMDB mengirim header CORS; tanpa ini WebGL menolak gambar
      im.decoding = 'async';
      im.onload = () => {
        if (stop || (img && img.naturalWidth >= im.naturalWidth)) return;
        img = im;
        draw();
        done();
      };
      im.src = u;
    }
  }

  draw();
  return { tex, load, redraw: draw };
}

/* ---------- Model kursi bioskop (satu geometri gabungan per tipe) ---------- */
/** std = kursi beludru standar (sandaran lebar berujung membulat); rec = recliner (lebih besar, konsol samping, sandaran kaki). */
function seatGeometry(kind: 'std' | 'rec') {
  const rec = kind === 'rec';
  const parts: THREE.BufferGeometry[] = [];
  // v = pengali warna: 1 = kain beludru, kecil = plastik atau logam gelap
  const add = (src: THREE.BufferGeometry, v: number) => {
    const g = src.index ? src.toNonIndexed() : src; // semua bagian harus sama-sama non-indexed agar bisa digabung
    if (g !== src) src.dispose();
    const n = g.attributes.position.count;
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(v), 3));
    parts.push(g);
  };
  const W = rec ? 0.52 : 0.5;
  const tilt = rec ? 0.2 : 0.12;
  const bh = rec ? 0.86 : 0.74; // tinggi sandaran
  const bt = rec ? 0.18 : 0.15; // tebal sandaran
  const by = rec ? 0.88 : 0.78;
  const bz = rec ? 0.27 : 0.25;

  // sandaran punggung: tebal, lebar, ujung atas membulat
  const back = new RoundedBoxGeometry(W, bh, bt, 6, 0.075);
  back.rotateX(tilt); back.translate(0, by, bz); add(back, 1);
  // panel tengah di sisi belakang sandaran (lebih gelap) agar terlihat berbingkai seperti kursi asli
  const panel = new RoundedBoxGeometry(W - 0.12, bh - 0.18, 0.03, 4, 0.012);
  panel.translate(0, 0, bt / 2 + 0.004); panel.rotateX(tilt); panel.translate(0, by, bz); add(panel, 0.8);

  const cushion = new RoundedBoxGeometry(W - 0.04, 0.14, rec ? 0.54 : 0.5, 4, 0.04);
  cushion.rotateX(-0.05); cushion.translate(0, rec ? 0.44 : 0.42, rec ? -0.03 : -0.02); add(cushion, 1);

  // sandaran tangan + penyangga + lubang gelas
  for (const s of [-1, 1]) {
    const arm = new RoundedBoxGeometry(0.06, 0.05, 0.46, 2, 0.02); arm.translate(s * (W / 2 + 0.01), 0.6, 0.02); add(arm, 0.14);
    const sup = new THREE.BoxGeometry(0.035, 0.3, 0.3); sup.translate(s * (W / 2 + 0.01), 0.43, 0.08); add(sup, 0.1);
  }
  const cup = new THREE.CylinderGeometry(0.036, 0.032, 0.014, 16); cup.translate(W / 2 + 0.01, 0.627, -0.12); add(cup, 0.03);

  if (rec) {
    for (const s of [-1, 1]) { const con = new RoundedBoxGeometry(0.05, 0.5, 0.56, 2, 0.015); con.translate(s * 0.265, 0.33, -0.01); add(con, 0.18); }
    const base = new THREE.BoxGeometry(0.42, 0.16, 0.46); base.translate(0, 0.08, 0.02); add(base, 0.1);
    const foot = new RoundedBoxGeometry(0.4, 0.3, 0.08, 2, 0.02); foot.rotateX(-0.2); foot.translate(0, 0.26, -0.32); add(foot, 0.9);
  } else {
    const post = new THREE.BoxGeometry(0.1, 0.36, 0.18); post.translate(0, 0.18, 0.06); add(post, 0.08);
    const foot = new THREE.BoxGeometry(0.3, 0.02, 0.26); foot.translate(0, 0.01, 0.04); add(foot, 0.08);
  }
  const g = mergeGeometries(parts, false);
  if (!g) throw new Error('Gagal membuat geometri kursi');
  parts.forEach((p) => p.dispose());
  return g;
}

const HAIR = ['#0c0a09', '#0c0a09', '#15100c', '#1d140e', '#2c1e13', '#3c2a1a', '#5a4630', '#8c7a60'];
const HIJAB = ['#b9a78c', '#566377', '#7d5a5a', '#cfc8b8', '#3d4a45'];
const CLOTH = ['#1b1c20', '#26242a', '#33302f', '#1d2630', '#40322b', '#2b3a33', '#4a4a50', '#5a2a2a'];

/* ---------- Pembuat adegan ---------- */
export function createCinema(canvas: HTMLCanvasElement, o: Opts): Cinema {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(o.width, o.height, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  RectAreaLightUniformsLib.init();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#030202');
  scene.fog = new THREE.FogExp2(0x040303, 0.018);
  const camera = new THREE.PerspectiveCamera(52, o.width / o.height, 0.05, 80);
  const th = THEME[o.art];

  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);
  const std = (p: THREE.MeshStandardMaterialParameters) => track(new THREE.MeshStandardMaterial(p));
  const basic = (p: THREE.MeshBasicMaterialParameters) => track(new THREE.MeshBasicMaterial(p));
  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
    track(g);
    const me = new THREE.Mesh(g, m);
    me.position.set(x, y, z);
    scene.add(me);
    return me;
  };

  /* lantai bertingkat */
  const carpet = track(carpetTex());
  const carpetMat = std({ map: carpet, roughness: 0.95 });
  const sideMat = std({ color: '#1b100e', roughness: 1 });
  const riserMat = std({ color: '#2a1714', roughness: 0.9 });
  mesh(new THREE.PlaneGeometry(HALF_W * 2, ROW_Z0 - 0.5), carpetMat, 0, 0, (ROW_Z0 - 0.5) / 2).rotation.x = -Math.PI / 2;
  for (let i = 0; i < N; i++) {
    const e = Math.max(eOf(i), 0.01);
    // urutan material box: +x, -x, +y, -y, +z, -z
    mesh(new THREE.BoxGeometry(HALF_W * 2, e, ROW_STEP), [sideMat, sideMat, carpetMat, sideMat, riserMat, sideMat], 0, e / 2, zOf(i));
  }
  /* lampu tangga di lorong */
  const stairMat = basic({ color: new THREE.Color(0.9, 0.5, 0.2), toneMapped: false });
  for (const ax of AISLE_XS) {
    for (let i = 1; i < N; i++) mesh(new THREE.BoxGeometry(0.12, 0.035, 0.02), stairMat, ax, eOf(i) - 0.035, zOf(i) - ROW_STEP / 2 + 0.012);
  }

  /* peron belakang (lantai di ujung baris terakhir) */
  const platD = BACK_Z - (zOf(N - 1) + ROW_STEP / 2);
  mesh(new THREE.BoxGeometry(HALF_W * 2, eOf(N - 1), platD), [sideMat, sideMat, carpetMat, sideMat, riserMat, sideMat], 0, eOf(N - 1) / 2, BACK_Z - platD / 2);
  /* tangga di sisi kiri-kanan: strip lampu di tiap anak tangga + lampu dinding rendah */
  for (const sx of [-1, 1]) {
    for (let i = 1; i < N; i++) {
      mesh(new THREE.BoxGeometry(0.55, 0.035, 0.02), stairMat, sx * (HALF_W - 0.5), eOf(i) - 0.035, zOf(i) - ROW_STEP / 2 + 0.012);
      mesh(new THREE.BoxGeometry(0.03, 0.05, 0.3), stairMat, sx * (HALF_W - 0.02), eOf(i) + 0.25, zOf(i));
    }
  }

  /* dinding samping, dinding depan/belakang (panel beralur), langit-langit */
  const wt = track(wallTex(BACK_Z / 1.0));
  const wallMat = std({ map: wt, roughness: 0.9 });
  mesh(new THREE.PlaneGeometry(BACK_Z, CEIL), wallMat, -HALF_W, CEIL / 2, BACK_Z / 2).rotation.y = Math.PI / 2;
  mesh(new THREE.PlaneGeometry(BACK_Z, CEIL), wallMat, HALF_W, CEIL / 2, BACK_Z / 2).rotation.y = -Math.PI / 2;
  const slatMat = std({ map: track(panelTex((HALF_W * 2) / 1.92)), roughness: 0.85 });
  mesh(new THREE.PlaneGeometry(HALF_W * 2, CEIL), slatMat, 0, CEIL / 2, 0.02);
  const back = mesh(new THREE.PlaneGeometry(HALF_W * 2, CEIL), slatMat, 0, CEIL / 2, BACK_Z);
  back.rotation.y = Math.PI;
  const ceil = mesh(new THREE.PlaneGeometry(HALF_W * 2, BACK_Z), std({ map: track(ceilTex((HALF_W * 2) / 0.6, BACK_Z / 0.6)), roughness: 1 }), 0, CEIL, BACK_Z / 2);
  ceil.rotation.x = Math.PI / 2;
  const lightMat = basic({ color: new THREE.Color(2.6, 2.3, 1.9), toneMapped: false });
  for (const x of [-6, -3.6, -1.2, 1.2, 3.6, 6]) {
    for (let z = 3; z < BACK_Z - 1; z += 4.2) {
      const d = mesh(new THREE.CircleGeometry(0.08, 20), lightMat, x, CEIL - 0.01, z);
      d.rotation.x = Math.PI / 2;
    }
  }
  mesh(new THREE.BoxGeometry(0.9, 0.5, 0.05), basic({ color: new THREE.Color(0.15, 0.15, 0.14), toneMapped: false }), 0, CEIL - 0.8, BACK_Z - 0.03); // jendela proyektor
  /* pengeras suara menggantung di plafon dekat layar */
  const spkMat = std({ color: '#0b0b0d', roughness: 0.5, metalness: 0.3 });
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.55, 0.38, 0.42), spkMat, sx * 4.9, CEIL - 0.3, 2.4).rotation.x = 0.35;
  /* lampu dinding bulat di kedua sisi ruangan (putih hangat dengan pendar lembut) */
  const lampMat = basic({ color: new THREE.Color(1.5, 1.35, 1.15), toneMapped: false });
  const dotMat = basic({ map: track(dotTex()), color: new THREE.Color('#ffe2b8'), transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  for (const sx of [-1, 1]) {
    for (let z = 1.6; z < BACK_Z - 1.5; z += 3.4) {
      const y = floorE(z) + 1.6;
      mesh(new THREE.CircleGeometry(0.07, 24), lampMat, sx * (HALF_W - 0.01), y, z).rotation.y = -sx * Math.PI / 2;
      mesh(new THREE.PlaneGeometry(1.0, 1.0), dotMat, sx * (HALF_W - 0.02), y, z).rotation.y = -sx * Math.PI / 2;
    }
  }

  /* ===== dinding depan: layar lebar melengkung seperti bioskop premium (IMAX), dinding gelap di sekelilingnya ===== */
  const screen = filmScreen(o.title, th.glow, SCR.w / SCR.h, renderer.capabilities.getMaxAnisotropy());
  const screenMap = track(screen.tex);
  const R = SCR_R;
  const phi = SCR.w / R / 2; // setengah sudut busur layar
  const half = R * Math.sin(phi); // setengah lebar (tali busur)
  // potongan silinder yang dilihat dari dalam: pusat lengkung berada di sisi penonton (z = R)
  const arc = (r: number, h: number, extra = 0) => new THREE.CylinderGeometry(r, r, h, 72, 1, true, Math.PI - phi - extra, (phi + extra) * 2);

  const screenGeo = arc(R, SCR.h);
  const uv = screenGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // dilihat dari dalam: balik horizontal agar tidak terbalik
  mesh(screenGeo, basic({ map: screenMap, side: THREE.BackSide, color: new THREE.Color(1, 1, 1), toneMapped: false }), 0, SCR.cy, R + 0.06);
  // masking hitam tipis di belakang layar sebagai tepi
  mesh(arc(R + 0.05, SCR.h + 0.3, 0.012), basic({ color: '#020202', side: THREE.BackSide }), 0, SCR.cy, R + 0.06);

  /* pendar cahaya (additive): pantulan layar di dinding sekitar dan di lantai depan, tanpa garis lampu */
  const glowT = track(glowTex());
  const glowMat = (color: THREE.ColorRepresentation, opacity: number) =>
    basic({ map: glowT, color: new THREE.Color(color), transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const haloMat = basic({ map: track(dotTex()), color: new THREE.Color(th.glow), transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  mesh(new THREE.PlaneGeometry(HALF_W * 2 + 2, SCR.h + 4), haloMat, 0, SCR.cy, 0.05);
  mesh(new THREE.PlaneGeometry(half * 2 + 0.8, 4.2), glowMat(th.glow, 0.3), 0, 0.016, 2.1).rotation.x = -Math.PI / 2;

  /* tirai beludru secukupnya: satu tirai tipis di tiap sisi layar + kain penutup tipis di atas */
  const vMat = std({ map: track(curtainTex((HALF_W * 2) / 1.4)), roughness: 1 });
  mesh(new THREE.BoxGeometry(HALF_W * 2, 0.4, 0.4), vMat, 0, CEIL - 0.2, 0.2);
  const dMat = std({ map: track(curtainTex(2)), roughness: 1 });
  const dw = HALF_W - (half + 0.12); // lebar sisa di luar tepi layar
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(dw, CEIL - 0.4, 0.3), dMat, sx * (HALF_W - dw / 2), (CEIL - 0.4) / 2, 0.15);

  /* pintu masuk & keluar ganda di dinding samping kiri dan kanan, di dekat baris paling depan (A)
     (tidak menempel layar dan bukan di belakang kursi): kayu gelap, panel, kaca sempit, gagang kuningan, papan petunjuk, tirai kecil di sisinya */
  const signMat = basic({ map: track(signTex()), color: new THREE.Color(1.3, 1.3, 1.3), toneMapped: false });
  const frameMat = std({ color: '#0a0706', roughness: 0.8 });
  const woodMat = std({ color: '#2b1a11', roughness: 0.55 });
  const doorPanelMat = std({ color: '#21130c', roughness: 0.6 });
  const brassMat = std({ color: '#b08a45', roughness: 0.3, metalness: 0.9 });
  const glassMat = basic({ color: new THREE.Color(0.75, 0.5, 0.3), toneMapped: false });
  const doorGlow = glowMat('#ffb060', 0.55);
  const landTop = std({ color: '#34181a', roughness: 0.95 });
  const dE = floorE(DOOR_Z); // tinggi lantai di depan pintu (dekat baris A: lantai datar)
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(sx * HALF_W, 0, DOOR_Z);
    g.rotation.y = -sx * Math.PI / 2; // sumbu z lokal menghadap ke dalam ruangan
    scene.add(g);
    const part = (geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], x: number, y: number, z: number) => {
      track(geo);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    if (dE > 0.01) part(new THREE.BoxGeometry(1.4, dE, 1.5), [sideMat, sideMat, landTop, sideMat, riserMat, sideMat], 0, dE / 2, 0.75); // pendaratan kecil bila lantai di sana bertingkat
    part(new THREE.BoxGeometry(1.3, 2.6, 0.1), frameMat, 0, dE + 1.3, 0.06);
    for (const sd of [-1, 1]) {
      const dx = sd * 0.29;
      part(new THREE.BoxGeometry(0.54, 2.3, 0.07), woodMat, dx, dE + 1.2, 0.1);
      part(new THREE.BoxGeometry(0.38, 0.85, 0.02), doorPanelMat, dx, dE + 0.6, 0.14); // panel bawah
      part(new THREE.BoxGeometry(0.38, 0.5, 0.02), doorPanelMat, dx, dE + 1.8, 0.14); // panel atas
      part(new THREE.BoxGeometry(0.08, 0.9, 0.02), glassMat, dx, dE + 1.2, 0.14); // kaca sempit (cahaya dari lobi)
      part(new THREE.BoxGeometry(0.4, 0.035, 0.04), brassMat, dx, dE + 1.05, 0.17); // palang dorong
      part(new THREE.BoxGeometry(0.2, 2.9, 0.12), dMat, sd * 0.88, dE + 1.45, 0.08); // tirai kecil di sisi pintu
    }
    part(new THREE.BoxGeometry(0.02, 2.3, 0.06), frameMat, 0, dE + 1.2, 0.13); // sambungan daun pintu
    part(new THREE.PlaneGeometry(0.9, 0.45), signMat, 0, dE + 2.95, 0.12);
    part(new THREE.PlaneGeometry(1.4, 1.4), doorGlow, 0, dE + 0.02, 0.7).rotation.x = -Math.PI / 2; // cahaya lobi jatuh ke lantai
    const spillDoor = new THREE.PointLight(0xffb870, 1.1, 6, 2);
    spillDoor.position.set(0, dE + 1.7, 1.0);
    g.add(spillDoor);
  }

  /* cahaya: pantulan layar + ambien tipis */
  const spill = new THREE.RectAreaLight(new THREE.Color(th.glow).lerp(new THREE.Color('#ffffff'), 0.7), 9, SCR.w, SCR.h);
  spill.position.set(0, SCR.cy, 0.3);
  spill.lookAt(0, SCR.cy - 1.5, 10);
  scene.add(spill);
  scene.add(new THREE.HemisphereLight(0x8a8fa4, 0x2a1d1a, 1.0));
  for (const z of [3.5, 8.5, 13.5]) {
    const dl = new THREE.PointLight(0xffd9a8, 1.1, 10, 2);
    dl.position.set(0, CEIL - 0.6, z);
    scene.add(dl);
  }
  const house = new THREE.DirectionalLight(0xfff1e0, 0.45);
  house.position.set(0.5, 7, BACK_Z);
  house.target.position.set(0, 1.5, 0);
  scene.add(house, house.target);

  /* kursi bioskop (instancing): standar untuk baris A-H, recliner untuk baris I-J */
  const stdGeo = track(seatGeometry('std'));
  const recGeo = track(seatGeometry('rec'));
  const stdMat = track(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color('#b84040') })); // beludru
  const recMat = track(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, sheen: 0.6, sheenRoughness: 0.7, sheenColor: new THREE.Color('#b84040') })); // beludru
  const nRec = ROWS.filter((r) => tierOf(r).key === 'recliner').length * COLS;
  const seatsStd = new THREE.InstancedMesh(stdGeo, stdMat, N * COLS - nRec);
  const seatsRec = new THREE.InstancedMesh(recGeo, recMat, nRec);
  const m4 = new THREE.Matrix4();
  const tint = new THREE.Color();
  const sr = rng('seats');
  let ks = 0;
  let kr = 0;
  for (let j = 0; j < N; j++) {
    const key = tierOf(ROWS[j]).key;
    const target = key === 'recliner' ? seatsRec : seatsStd;
    for (let c = 1; c <= COLS; c++) {
      m4.makeTranslation(xm(c), eOf(j), zOf(j));
      const idx = key === 'recliner' ? kr++ : ks++;
      target.setMatrixAt(idx, m4);
      tint.set(TIER_HEX[key]).multiplyScalar(0.92 + sr() * 0.12);
      target.setColorAt(idx, tint);
    }
  }
  scene.add(seatsStd, seatsRec);
  const mineMat = std({ vertexColors: true, color: '#3ddc97', emissive: '#14a06a', emissiveIntensity: 0.55, roughness: 0.6 });
  const mine = new THREE.Mesh(stdGeo, mineMat);
  mine.scale.setScalar(1.012);
  mine.visible = false;
  scene.add(mine);
  const mineLight = new THREE.PointLight(0x4dffb0, 1.6, 3.2, 2);
  mineLight.visible = false;
  scene.add(mineLight);

  /* penonton di kursi yang sudah terisi (dimatikan lewat SHOW_PEOPLE) */
  const headGeo = track(new THREE.SphereGeometry(0.105, 20, 14));
  const shoulderGeo = track(new THREE.CapsuleGeometry(0.085, 0.27, 4, 12));
  shoulderGeo.rotateZ(Math.PI / 2);
  const headMat = std({ roughness: 0.7 });
  const bodyMat = std({ roughness: 0.9 });
  const heads = new THREE.InstancedMesh(headGeo, headMat, N * COLS);
  const shoulders = new THREE.InstancedMesh(shoulderGeo, bodyMat, N * COLS);
  heads.count = shoulders.count = 0;
  scene.add(heads, shoulders);
  const pe = new THREE.Euler();
  const pq = new THREE.Quaternion();
  const pp = new THREE.Vector3();
  const ps = new THREE.Vector3();
  const pc = new THREE.Color();
  const SHOW_PEOPLE = false; // tanpa penonton, pandangan langsung bersih

  function setTaken(taken: Set<string>) {
    if (!SHOW_PEOPLE) { heads.count = shoulders.count = 0; return; }
    let n = 0;
    for (const id of taken) {
      if (!isValidSeat(id)) continue;
      const r = rng(id);
      const j = rowIdx(id);
      const x = xm(seatCol(id)) + (r() - 0.5) * 0.06;
      const base = eOf(j);
      const tall = (r() - 0.5) * 0.08;
      const z = zOf(j);
      const hijab = r() < 0.12;
      pe.set((r() - 0.5) * 0.25, (r() - 0.5) * 0.9, (r() - 0.5) * 0.14);
      pq.setFromEuler(pe);
      pp.set(x, base + 1.2 + tall, z + 0.15 + (r() - 0.5) * 0.04);
      ps.set(hijab ? 1.12 : 1, hijab ? 1.2 : 1.12, hijab ? 1.15 : 1.02);
      m4.compose(pp, pq, ps);
      heads.setMatrixAt(n, m4);
      heads.setColorAt(n, pc.set(hijab ? HIJAB[(r() * HIJAB.length) | 0] : HAIR[(r() * HAIR.length) | 0]));
      pe.set(0, 0, (r() - 0.5) * 0.12);
      pq.setFromEuler(pe);
      pp.set(x, base + 0.99 + tall * 0.6, z + 0.14);
      ps.set(1, 1, 0.95);
      m4.compose(pp, pq, ps);
      shoulders.setMatrixAt(n, m4);
      shoulders.setColorAt(n, pc.set(CLOTH[(r() * CLOTH.length) | 0]));
      n++;
    }
    heads.count = shoulders.count = n;
    heads.instanceMatrix.needsUpdate = shoulders.instanceMatrix.needsUpdate = true;
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
    if (shoulders.instanceColor) shoulders.instanceColor.needsUpdate = true;
    request();
  }

  /* pasca-proses: bloom halus */
  const size = new THREE.Vector2(o.width, o.height);
  const pr = renderer.getPixelRatio();
  const target = new THREE.WebGLRenderTarget(o.width * pr, o.height * pr, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(size, 0.2, 0.4, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.setPixelRatio(pr);
  composer.setSize(o.width, o.height);

  /* kamera: masuk dari pintu di dinding samping, jalan di lorong samping ke baris kursi, lalu berbalik menghadap layar */
  type Pt = { x: number; z: number };
  type Anim = { t0: number; dur: number; pts: Pt[]; cum: number[]; len: number; entry: boolean };
  const EYE = 1.55;
  let cur: Pt = { x: -(HALF_W - 0.9), z: DOOR_Z };
  let atEntry = true; // pergerakan pertama dimulai dari pintu
  let anim: Anim | null = null;
  let raf = 0;
  let disposed = false;

  let lookYaw = 0;
  let lookPitch = 0;
  let fitHf = (64 * Math.PI) / 180;
  function applyFov(w: number, h: number) {
    const a = w / h;
    const hf = fitHf; // sudut horizontal agar seluruh layar muat
    const vf = clamp((2 * Math.atan(Math.tan(hf / 2) / a) * 180) / Math.PI, 48, 100);
    camera.fov = vf;
    camera.aspect = a;
    camera.updateProjectionMatrix();
  }
  function fit(t: Pt) {
    fitHf = clamp(2 * Math.atan(((SCR.w / 2) * 1.08) / Math.hypot(t.z, t.x)), 1.12, 1.75);
    applyFov(camera.aspect, 1);
  }

  /** face: 1 = menghadap layar, 0 = menghadap arah jalan (head, sudut arah jalan). */
  function pose(x: number, z: number, bob: number, face = 1, head = 0) {
    camera.position.set(x, floorE(z) + EYE + bob, z);
    const dz = Math.max(0.5, z);
    const want = Math.atan2(SCR.cy - camera.position.y, dz) * 0.8;
    const pitchScreen = clamp(want, 0.05, 0.36);
    const pitch = 0.03 + (pitchScreen - 0.03) * face;
    const toScreen = Math.atan2(-0.8 * x, z); // arah ke layar (sedikit condong ke tengah)
    const yaw = toScreen + wrapPi(head - toScreen) * (1 - face);
    camera.rotation.set(pitch + lookPitch, -yaw + lookYaw, 0, 'YXZ');
  }

  function setSeat(seat: string | null, instant = false) {
    lookYaw = lookPitch = 0;
    const fromDoor = atEntry;
    atEntry = false;
    const pts: Pt[] = [];
    let tgt: Pt;
    if (seat && isValidSeat(seat)) {
      const col = seatCol(seat);
      const i = rowIdx(seat);
      const ai = col <= 7 ? 0 : 1;
      const ax = AISLE_XS[ai];
      tgt = { x: xm(col), z: zOf(i) + 0.55 };
      fit(tgt);
      if (fromDoor) {
        // pintu di dinding samping (kiri untuk kolom 1-7, kanan untuk 8-14) -> lorong samping -> baris kursi -> kursi
        const sx = ai === 0 ? -1 : 1;
        const cx = sx * (HALF_W - 1.4);
        cur = { x: sx * (HALF_W - 0.9), z: DOOR_Z };
        pts.push({ ...cur }, { x: cx, z: DOOR_Z }, { x: cx, z: tgt.z }, tgt);
      } else {
        pts.push({ ...cur }, { x: ax, z: cur.z }, { x: ax, z: tgt.z }, tgt);
      }
      mine.geometry = tierOf(seat[0]).key === 'recliner' ? recGeo : stdGeo;
      mine.position.set(xm(col), eOf(i), zOf(i));
      mineLight.position.set(xm(col), eOf(i) + 0.9, zOf(i) + 0.2);
      mine.visible = mineLight.visible = true;
    } else {
      tgt = { x: 0, z: zOf(3) + 0.55 };
      fit(tgt);
      if (fromDoor) cur = { x: -(HALF_W - 0.9), z: DOOR_Z };
      pts.push({ ...cur }, { x: 0, z: tgt.z }, tgt);
      mine.visible = mineLight.visible = false;
    }
    const clean: Pt[] = [pts[0]];
    for (const p of pts.slice(1)) {
      const l = clean[clean.length - 1];
      if (Math.hypot(p.x - l.x, p.z - l.z) > 0.01) clean.push(p);
    }
    const cum = [0];
    for (let i = 1; i < clean.length; i++) cum.push(cum[i - 1] + Math.hypot(clean[i].x - clean[i - 1].x, clean[i].z - clean[i - 1].z));
    const len = cum[cum.length - 1];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (instant || reduce || len < 0.01) {
      anim = null;
      cur = tgt;
      pose(tgt.x, tgt.z, 0);
      request();
      return;
    }
    anim = { t0: performance.now(), dur: Math.min(3400, 1300 + len * 85), pts: clean, cum, len, entry: fromDoor };
    cur = tgt;
    request();
  }

  function pointAt(a: Anim, s: number): Pt {
    let i = 1;
    while (i < a.cum.length - 1 && a.cum[i] < s) i++;
    const seg = a.cum[i] - a.cum[i - 1] || 1;
    const q = clamp((s - a.cum[i - 1]) / seg, 0, 1);
    return {
      x: a.pts[i - 1].x + (a.pts[i].x - a.pts[i - 1].x) * q,
      z: a.pts[i - 1].z + (a.pts[i].z - a.pts[i - 1].z) * q,
    };
  }

  function step(now: number) {
    if (!anim) return false;
    const a = anim;
    const t = Math.min(1, (now - a.t0) / a.dur);
    const u = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // ease in-out
    const s = u * a.len;
    const p = pointAt(a, s);
    const walking = t > 0.05 && t < 0.92 ? 1 : 0;
    const bob = Math.sin(s * 6.2) * 0.014 * walking;
    if (a.entry) {
      // menghadap arah jalan, lalu berbalik menghadap layar di sepertiga akhir perjalanan
      const ahead = pointAt(a, Math.min(a.len, s + 1.4));
      const hx = ahead.x - p.x;
      const hz = ahead.z - p.z;
      const turnFrom = Math.max(0, a.len - 3.4);
      let face = a.len - turnFrom > 0.01 ? clamp((s - turnFrom) / (a.len - turnFrom), 0, 1) : 1;
      face = face * face * (3 - 2 * face);
      const head = Math.hypot(hx, hz) > 0.05 ? Math.atan2(hx, -hz) : Math.atan2(-0.8 * p.x, p.z);
      pose(p.x, p.z, bob, t >= 1 ? 1 : face, head);
    } else {
      pose(p.x, p.z, bob);
    }
    if (t >= 1) anim = null;
    return !!anim;
  }

  function frame(now: number) {
    raf = 0;
    if (disposed) return;
    const more = step(now);
    composer.render();
    if (more) request();
  }
  function request() {
    if (!raf && !disposed) raf = requestAnimationFrame(frame);
  }

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    size.set(w, h);
    applyFov(w, h);
    request();
  }

  // geser (drag) untuk melihat sekeliling, putaran penuh 360°
  let drag: { id: number; x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => {
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  };
  const onMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    lookYaw = Math.max(-3.1, Math.min(3.1, lookYaw + (e.clientX - drag.x) * 0.004));
    lookPitch = Math.max(-0.6, Math.min(0.75, lookPitch + (e.clientY - drag.y) * 0.004));
    drag.x = e.clientX;
    drag.y = e.clientY;
    pose(cur.x, cur.z, 0);
    request();
  };
  const onUp = (e: PointerEvent) => {
    if (drag && e.pointerId === drag.id) drag = null;
    canvas.style.cursor = 'grab';
  };
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  // posisi awal: di depan pintu samping (langsung ditimpa oleh setSeat)
  applyFov(o.width, o.height);
  pose(cur.x, cur.z, 0);
  request();
  // muat gambar film untuk layar; setelah font judul termuat, gambar ulang judulnya
  screen.load(o.images ?? [], () => { if (!disposed) request(); });
  document.fonts?.ready.then(() => {
    if (disposed) return;
    screen.redraw();
    request();
  });

  return {
    setSeat,
    setTaken,
    resize,
    dispose() {
      disposed = true;
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      cancelAnimationFrame(raf);
      disposables.forEach((d) => d.dispose());
      seatsStd.dispose();
      seatsRec.dispose();
      heads.dispose();
      shoulders.dispose();
      composer.dispose();
      target.dispose();
      renderer.dispose();
    },
  };
}