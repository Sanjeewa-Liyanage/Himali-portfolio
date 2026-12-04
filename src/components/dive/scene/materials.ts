// Shared materials, created once and reused by every scene object.

import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  SRGBColorSpace,
} from 'three';

export const PALETTE = {
  ocean: new Color('#030B15'),
  navy: new Color('#071B2D'),
  teal: new Color('#1C6570'),
  spot: new Color('#DDF7FF'),
  amber: new Color('#E5AD59'),
};

let cache: ReturnType<typeof build> | null = null;

function build() {
  return {
    brushed: new MeshStandardMaterial({ color: '#8d9ba3', metalness: 0.85, roughness: 0.38 }),
    darkMetal: new MeshStandardMaterial({ color: '#2a3338', metalness: 0.7, roughness: 0.5 }),
    weathered: new MeshStandardMaterial({ color: '#4c5a5c', metalness: 0.45, roughness: 0.72 }),
    rubber: new MeshStandardMaterial({ color: '#101417', metalness: 0, roughness: 0.92 }),
    foam: new MeshStandardMaterial({ color: '#b9823f', metalness: 0.05, roughness: 0.62 }),
    cable: new MeshStandardMaterial({ color: '#1b2024', metalness: 0.1, roughness: 0.8 }),
    glass: new MeshPhysicalMaterial({
      color: '#bfe9f5',
      metalness: 0,
      roughness: 0.06,
      transparent: true,
      opacity: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      depthWrite: false,
      side: DoubleSide,
    }),
    rock: new MeshStandardMaterial({ color: '#0f2a33', metalness: 0, roughness: 0.96, flatShading: true }),
    rockDark: new MeshStandardMaterial({ color: '#08161d', metalness: 0, roughness: 1, flatShading: true }),
    lens: new MeshStandardMaterial({ color: '#0a0f12', metalness: 0.2, roughness: 0.15 }),
    lampOff: new MeshStandardMaterial({ color: '#7d8d95', emissive: '#DDF7FF', emissiveIntensity: 0.05, roughness: 0.2 }),
    lampOn: new MeshBasicMaterial({ color: '#f2fcff', toneMapped: false }),
    tealLight: new MeshBasicMaterial({ color: '#4fd6c8', toneMapped: false }),
    amberLight: new MeshBasicMaterial({ color: '#E5AD59', toneMapped: false }),
    dimLight: new MeshStandardMaterial({ color: '#25343a', emissive: '#1C6570', emissiveIntensity: 0.25 }),
    beam: new MeshBasicMaterial({
      color: '#bfefff',
      transparent: true,
      opacity: 0.05,
      blending: AdditiveBlending,
      depthWrite: false,
      side: DoubleSide,
    }),
  };
}

export function materials() {
  if (!cache) cache = build();
  return cache;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

const textures = new Map<string, CanvasTexture>();

function cached(key: string, make: () => CanvasTexture) {
  let t = textures.get(key);
  if (!t) {
    t = make();
    textures.set(key, t);
  }
  return t;
}

/** Small identification mark, e.g. "SL-01", on dark plate. */
export function markTexture(label: string, sub = '') {
  return cached(`mark:${label}:${sub}`, () =>
    canvasTexture(256, 96, (ctx) => {
      ctx.fillStyle = '#c38a45';
      ctx.fillRect(0, 0, 256, 96);
      ctx.fillStyle = '#1a1a17';
      ctx.font = '600 46px ui-monospace, Menlo, Consolas, monospace';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 16, 40);
      if (sub) {
        ctx.font = '500 20px ui-monospace, Menlo, Consolas, monospace';
        ctx.fillText(sub, 18, 78);
      }
    }),
  );
}

/** Abstract interface layouts for exhibit screens. Deliberately generic: no fake screenshots. */
export function screenTexture(kind: 'console' | 'phone' | 'log', label = '') {
  return cached(`screen:${kind}:${label}`, () => {
    const w = kind === 'phone' ? 192 : 384;
    const h = kind === 'phone' ? 384 : 240;
    return canvasTexture(w, h, (ctx) => {
      ctx.fillStyle = '#04141d';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(221,247,255,0.35)';
      ctx.fillStyle = 'rgba(221,247,255,0.16)';
      ctx.lineWidth = 2;
      if (kind === 'console') {
        ctx.fillRect(0, 0, w, 26);
        ctx.fillStyle = 'rgba(229,173,89,0.8)';
        ctx.fillRect(14, 9, 40, 8);
        ctx.fillStyle = 'rgba(221,247,255,0.14)';
        ctx.fillRect(18, 44, 200, 18);
        ctx.fillRect(18, 72, 140, 10);
        for (let i = 0; i < 3; i++) ctx.strokeRect(18 + i * 118, 104, 104, 70);
        ctx.fillRect(18, 190, 348, 10);
        ctx.fillRect(18, 210, 220, 10);
      } else if (kind === 'phone') {
        ctx.fillRect(16, 22, 100, 12);
        ctx.beginPath();
        ctx.arc(w - 30, 28, 10, 0, Math.PI * 2);
        ctx.fill();
        for (let i = 0; i < 4; i++) {
          ctx.strokeRect(16, 60 + i * 74, w - 32, 60);
          ctx.fillRect(28, 72 + i * 74, 70, 10);
          ctx.fillRect(28, 92 + i * 74, 110, 8);
        }
        ctx.fillStyle = 'rgba(229,173,89,0.8)';
        ctx.fillRect(w / 2 - 30, h - 20, 60, 5);
      } else {
        ctx.fillStyle = 'rgba(79,214,200,0.85)';
        ctx.font = '600 44px ui-monospace, Menlo, Consolas, monospace';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, 24, 70);
        ctx.fillStyle = 'rgba(221,247,255,0.18)';
        for (let i = 0; i < 4; i++) ctx.fillRect(24, 130 + i * 24, 150 + ((i * 53) % 160), 10);
      }
    });
  });
}

/** Soft vertical gradient used for light shafts and the surface glow. */
export function gradientTexture() {
  return cached('gradient', () =>
    canvasTexture(4, 128, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, 'rgba(255,255,255,0.9)');
      g.addColorStop(0.5, 'rgba(255,255,255,0.25)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 4, 128);
    }),
  );
}

/** Caustic-like pattern for the underside of the surface. */
export function surfaceTexture() {
  return cached('surface', () => {
    const tex = canvasTexture(256, 256, (ctx) => {
      ctx.fillStyle = '#2f8796';
      ctx.fillRect(0, 0, 256, 256);
      let seed = 7;
      const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      };
      for (let i = 0; i < 90; i++) {
        const x = rnd() * 256;
        const y = rnd() * 256;
        const r = 10 + rnd() * 34;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(190,240,245,0.35)');
        g.addColorStop(1, 'rgba(190,240,245,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
    });
    tex.wrapS = tex.wrapT = RepeatWrapping;
    tex.repeat.set(6, 6);
    return tex;
  });
}
