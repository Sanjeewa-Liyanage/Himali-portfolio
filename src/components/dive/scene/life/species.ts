// Species geometry. Each builder returns a fresh geometry (head +z), vertex coloured.
// Builders with light organs return a two-group geometry: group 0 = body, group 1 = photophores.

import { BufferGeometry, Color, Vector3 } from 'three';
import {
  assemble,
  body,
  countershade,
  flatFin,
  limb,
  merge,
  sideFin,
  smooth,
  sphere,
  spindle,
  v3,
  withLights,
} from './anatomy';

/** Mirror across the body's midline, keeping triangle winding (and so lighting) correct. */
function mirror(g: BufferGeometry) {
  const m = g.clone().scale(-1, 1, 1);
  const idx = m.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const b = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, b);
    }
  }
  m.computeVertexNormals();
  return m;
}
const eyes = (r: number, x: number, y: number, z: number, color = '#060708'): [BufferGeometry, string][] => [
  [sphere(r, [1, 1, 1], [x, y, z], 8), color],
  [sphere(r, [1, 1, 1], [-x, y, z], 8), color],
];

/** Spheres placed along a list of points: used for photophore rows. */
function dots(points: Vector3[], r: number) {
  return merge(points.map((p) => sphere(r, [1, 1, 1], [p.x, p.y, p.z], 5)));
}

// ---------------------------------------------------------------------------
// Sunlight zone
// ---------------------------------------------------------------------------

export function sardine() {
  const L = 0.22;
  const w = (t: number) => 0.015 * spindle(t, 0.58, 0.8) + 0.002;
  const h = (t: number) => 0.032 * spindle(t, 0.55, 0.75) + 0.003;
  const fin = '#5d7c8c';
  return assemble([
    [body({ length: L, width: w, height: h, rings: 18, radial: 10 }), countershade('#1d4a66', '#eef3f6', { mid: '#9ebfcf', sharp: 0.3 })],
    [sideFin([[-0.104, 0.004], [-0.148, 0.036], [-0.13, 0], [-0.148, -0.036], [-0.104, -0.004]]), fin],
    [sideFin([[0.03, 0.028], [-0.01, 0.052], [-0.012, 0.028]]), fin],
    ...eyes(0.0065, 0.011, 0.006, 0.084),
  ]);
}

export function tuna() {
  const L = 0.9;
  const w = (t: number) => 0.082 * spindle(t, 0.58, 0.85) + 0.008;
  const h = (t: number) => 0.112 * spindle(t, 0.56, 0.8) + 0.01;
  const fin = '#18304f';
  const yellow = '#e4b52f';
  const finlets: [BufferGeometry, string][] = [];
  for (let i = 0; i < 7; i++) {
    const z = -0.1 - i * 0.042;
    const y = h(z / L + 0.5);
    finlets.push([sideFin([[z, y - 0.004], [z - 0.034, y + 0.024], [z - 0.036, y - 0.004]]), yellow]);
    finlets.push([sideFin([[z, -y + 0.004], [z - 0.034, -y - 0.024], [z - 0.036, -y + 0.004]]), yellow]);
  }
  const pect = flatFin([[0, 0.02], [0.2, -0.16], [0.17, -0.18], [0, -0.04]]).rotateZ(-0.45).translate(0.07, -0.01, 0.2);
  return assemble([
    [body({ length: L, width: w, height: h, rings: 30, radial: 14 }), countershade('#0e2448', '#d9e0e5', { mid: '#7090ad', sharp: 0.22 })],
    [sideFin([[-0.43, 0.014], [-0.5, 0.12], [-0.575, 0.235], [-0.53, 0.1], [-0.5, 0], [-0.53, -0.1], [-0.575, -0.235], [-0.5, -0.12], [-0.43, -0.014]]), fin],
    [sideFin([[0.2, 0.098], [0.12, 0.16], [0.04, 0.105]]), fin],
    [sideFin([[0.05, 0.1], [-0.07, 0.23], [-0.03, 0.1]]), yellow],
    [sideFin([[0.05, -0.1], [-0.07, -0.21], [-0.03, -0.1]]), yellow],
    [pect, fin],
    [mirror(pect), fin],
    ...finlets,
    ...eyes(0.017, 0.044, 0.022, 0.33, '#0b0b0b'),
  ]);
}

export function dolphin() {
  const L = 1.75;
  const w = (t: number) => 0.16 * spindle(t, 0.6, 0.62) + 0.022;
  const h = (t: number) => 0.18 * spindle(t, 0.58, 0.62) + 0.02;
  const skinFn = countershade('#56646e', '#dfe2e4', { mid: '#8b98a1', sharp: 0.3 });
  const pect = flatFin([[0, 0.05], [0.24, -0.14], [0.2, -0.19], [0, -0.07]]).rotateZ(-0.7).translate(0.12, -0.1, 0.42);
  return assemble([
    [body({ length: L, width: w, height: h, center: (t) => -0.02 * t, rings: 32, radial: 16 }), skinFn],
    [sphere(0.045, [1, 0.75, 2.6], [0, -0.035, 0.9], 10), skinFn],
    [sideFin([[0.22, 0.16], [-0.02, 0.4], [-0.11, 0.39], [-0.06, 0.32], [-0.08, 0.16]]), '#4d5a63'],
    [flatFin([[0, -0.78], [0.29, -1.0], [0.23, -1.05], [0, -0.95], [-0.23, -1.05], [-0.29, -1.0]]), '#4d5a63'],
    [pect, '#56646e'],
    [mirror(pect), '#56646e'],
    ...eyes(0.014, 0.1, 0.0, 0.66),
  ]);
}

export function greatWhite() {
  const L = 2.6;
  // Thick shoulders, a slim caudal peduncle and a conical snout.
  const taper = (t: number) => (0.3 + 0.7 * smooth(0, 0.5, t)) * (1 - 0.35 * smooth(0.82, 1, t));
  const w = (t: number) => 0.25 * spindle(t, 0.6, 1.05) * taper(t) + 0.018;
  const h = (t: number) => 0.3 * spindle(t, 0.58, 1.05) * taper(t) + 0.02;
  const fin = '#4a565c';
  const pect = flatFin([[0, 0.12], [0.5, -0.24], [0.42, -0.32], [0, -0.12]]).rotateZ(-0.45).translate(0.2, -0.16, 0.42);
  const base = countershade('#4c585e', '#eef0ec', { sharp: 0.07, line: 0.12 });
  const gill = new Color('#2a3236');
  const shade = (p: Vector3, n: Vector3) => {
    const c = base(p, n);
    // Five gill slits behind the head.
    if (p.z > 0.62 && p.z < 0.86 && n.y > -0.45 && n.y < 0.5 && Math.sin((p.z - 0.62) * 105) > 0.82) c.lerp(gill, 0.85);
    return c;
  };
  return assemble([
    [body({ length: L, width: w, height: h, center: (t) => 0.03 * smooth(0.7, 1, t), rings: 34, radial: 16 }), shade],
    [sideFin([[0.32, 0.26], [-0.02, 0.64], [-0.13, 0.6], [-0.07, 0.27]]), fin],
    [sideFin([[-1.2, 0.05], [-1.47, 0.56], [-1.57, 0.53], [-1.42, 0.06], [-1.5, -0.33], [-1.43, -0.35], [-1.22, -0.05]]), fin],
    [sideFin([[-0.78, 0.13], [-0.86, 0.22], [-0.9, 0.12]]), fin],
    [sideFin([[-0.8, -0.13], [-0.87, -0.21], [-0.92, -0.12]]), fin],
    [pect, fin],
    [mirror(pect), fin],
    ...eyes(0.022, 0.135, 0.07, 0.96),
  ]);
}

export function humpback() {
  const L = 10;
  const w = (t: number) => 0.92 * spindle(t, 0.62, 0.55) + 0.06;
  const h = (t: number) => 0.86 * spindle(t, 0.6, 0.62) + 0.05;
  const pale = '#c4c9c6';
  const pect = flatFin([[0, 0.45], [3.1, -1.0], [3.0, -1.4], [0, -0.35]]).rotateZ(-0.55).translate(0.78, -0.35, 2.0);
  return assemble([
    [body({ length: L, width: w, height: h, center: (t) => -0.25 * smooth(0.82, 1, t), rings: 36, radial: 18 }), countershade('#1b242a', '#8f999c', { sharp: 0.25 })],
    [sideFin([[-1.3, 0.8], [-1.85, 1.15], [-2.35, 0.72]]), '#1b242a'],
    [flatFin([[0, -4.55], [2.1, -5.9], [1.75, -6.15], [0, -5.6], [-1.75, -6.15], [-2.1, -5.9]]), '#1b242a'],
    [pect, pale],
    [mirror(pect), pale],
    ...eyes(0.07, 0.72, -0.35, 3.6),
  ]);
}

export function chromis() {
  const L = 0.1;
  const w = (t: number) => 0.008 * spindle(t, 0.6, 0.6) + 0.001;
  const h = (t: number) => 0.023 * spindle(t, 0.58, 0.55) + 0.002;
  return assemble([
    [body({ length: L, width: w, height: h, rings: 14, radial: 10 }), countershade('#2f84b8', '#a9e0ef', { sharp: 0.4 })],
    [sideFin([[-0.045, 0.004], [-0.075, 0.025], [-0.064, 0], [-0.075, -0.025], [-0.045, -0.004]]), '#3c9ac9'],
    [sideFin([[0.025, 0.02], [-0.04, 0.03], [-0.045, 0.008]]), '#3c9ac9'],
    ...eyes(0.005, 0.006, 0.004, 0.035),
  ]);
}

// ---------------------------------------------------------------------------
// Twilight zone
// ---------------------------------------------------------------------------

export function lanternfish() {
  const L = 0.16;
  const w = (t: number) => 0.013 * spindle(t, 0.62, 0.6) + 0.002;
  const h = (t: number) => 0.023 * spindle(t, 0.62, 0.6) + 0.003;
  const fin = '#2a3a45';
  const b = assemble([
    [body({ length: L, width: w, height: h, rings: 18, radial: 10 }), countershade('#1a2832', '#7d8f99', { sharp: 0.3 })],
    [sideFin([[-0.075, 0.003], [-0.108, 0.026], [-0.095, 0], [-0.108, -0.026], [-0.075, -0.003]]), fin],
    [sideFin([[0.02, 0.02], [-0.015, 0.04], [-0.02, 0.02]]), fin],
    ...eyes(0.011, 0.009, 0.006, 0.061, '#11161a'),
  ]);
  const pts: Vector3[] = [];
  for (let z = -0.06; z <= 0.05; z += 0.011) {
    const t = z / L + 0.5;
    pts.push(v3(w(t) * 0.85, -h(t) * 0.6, z), v3(-w(t) * 0.85, -h(t) * 0.6, z));
    if (Math.round(z * 1000) % 2 === 0) pts.push(v3(w(t) * 0.6, -h(t) * 0.9, z), v3(-w(t) * 0.6, -h(t) * 0.9, z));
  }
  return withLights(b, dots(pts, 0.0032));
}

export function hatchetfish() {
  const L = 0.1;
  const w = (t: number) => 0.0065 * spindle(t, 0.6, 0.6) + 0.001;
  const h = (t: number) => 0.036 * spindle(t, 0.62, 0.45) * (0.4 + 0.6 * smooth(0.1, 0.35, t)) + 0.003;
  const c = (t: number) => -0.016 * spindle(t, 0.58, 0.8);
  const b = assemble([
    [body({ length: L, width: w, height: h, center: c, rings: 18, radial: 10 }), countershade('#53656f', '#dbe4ea', { sharp: 0.5 })],
    [sideFin([[-0.046, 0.002], [-0.066, 0.016], [-0.06, 0], [-0.066, -0.016], [-0.046, -0.002]]), '#9fb1ba'],
    ...eyes(0.0075, 0.005, 0.016, 0.034, '#0d1012'),
  ]);
  const pts: Vector3[] = [];
  for (let z = -0.03; z <= 0.035; z += 0.006) {
    const t = z / L + 0.5;
    pts.push(v3(0.003, c(t) - h(t) * 0.95, z), v3(-0.003, c(t) - h(t) * 0.95, z));
  }
  return withLights(b, dots(pts, 0.0026));
}

export function bristlemouth() {
  const L = 0.085;
  const w = (t: number) => 0.0045 * spindle(t, 0.6, 0.7) + 0.0008;
  const h = (t: number) => 0.0075 * spindle(t, 0.62, 0.7) + 0.001;
  const b = assemble([
    [body({ length: L, width: w, height: h, rings: 12, radial: 8 }), countershade('#1a1d21', '#3b4248')],
    [sideFin([[-0.04, 0.001], [-0.055, 0.009], [-0.055, -0.009], [-0.04, -0.001]]), '#25292d'],
  ]);
  const pts: Vector3[] = [];
  for (let z = -0.03; z <= 0.035; z += 0.009) pts.push(v3(0.003, -0.006, z), v3(-0.003, -0.006, z));
  return withLights(b, dots(pts, 0.0018));
}

/** Small mesopelagic squid. Mantle tip at +z, arms trailing to -z. */
export function squid(scale = 1) {
  const L = 0.3;
  const w = (t: number) => 0.04 * spindle(t, 0.28, 0.55) + 0.004;
  const shade = countershade('#86303e', '#c98a8e', { sharp: 0.5 });
  const fin = flatFin([[0, 0.06], [0.07, 0.11], [0, 0.16]]);
  const parts: [BufferGeometry, string | ((p: Vector3, n: Vector3) => Color)][] = [
    [body({ length: L, width: w, height: (t) => w(t) * 0.92, rings: 18, radial: 12 }), shade],
    [fin, '#913844'],
    [mirror(fin), '#913844'],
    [sphere(0.034, [1, 0.88, 1.1], [0, 0, -0.17], 10), shade],
    ...eyes(0.013, 0.028, 0.008, -0.165, '#14100f'),
  ];
  const tips: Vector3[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const long = i === 2 || i === 7;
    const r = 0.022;
    const len = long ? 0.3 : 0.17;
    const p0 = v3(Math.cos(a) * r, Math.sin(a) * r, -0.19);
    const p1 = v3(Math.cos(a) * r * 1.6, Math.sin(a) * r * 1.6, -0.19 - len * 0.5);
    const p2 = v3(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3 - 0.005, -0.19 - len);
    parts.push([limb([p0, p1, p2], long ? 0.0045 : 0.006, 0.0015, 4), '#9a4150']);
    tips.push(p2);
  }
  const lights: Vector3[] = [...tips];
  // Scattered photophores on the mantle, as on firefly squid.
  for (let i = 0; i < 26; i++) {
    const t = 0.15 + ((i * 0.618) % 1) * 0.75;
    const a = i * 2.39996;
    const z = (t - 0.5) * L;
    lights.push(v3(Math.cos(a) * w(t) * 1.02, Math.sin(a) * w(t) * 0.94, z));
  }
  const g = withLights(assemble(parts), dots(lights, 0.0042));
  if (scale !== 1) g.scale(scale, scale, scale);
  return g;
}

export function krill() {
  const L = 0.06;
  const w = (t: number) => 0.0055 * spindle(t, 0.65, 0.6) + 0.0008;
  const c = (t: number) => 0.004 * Math.sin(Math.PI * t);
  const legs: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const z = 0.012 - i * 0.006;
    legs.push(limb([v3(0, -0.003, z), v3(0.002, -0.011, z - 0.002)], 0.0008, 0.0004, 3));
  }
  return assemble([
    [body({ length: L, width: w, height: (t) => w(t) * 1.25, center: c, rings: 14, radial: 8 }), '#d6745a'],
    [merge(legs), '#e39a83'],
    [limb([v3(0.002, 0.002, 0.03), v3(0.006, 0.008, 0.06), v3(0.01, 0.006, 0.09)], 0.0006, 0.0003, 3), '#e39a83'],
    [limb([v3(-0.002, 0.002, 0.03), v3(-0.006, 0.008, 0.06), v3(-0.01, 0.006, 0.09)], 0.0006, 0.0003, 3), '#e39a83'],
    ...eyes(0.0025, 0.004, 0.003, 0.027, '#111'),
  ]);
}

// ---------------------------------------------------------------------------
// Midnight zone
// ---------------------------------------------------------------------------

/** Black seadevil anglerfish. Group 1 is the glowing esca. */
export function anglerfish() {
  const L = 0.55;
  const w = (t: number) => 0.19 * spindle(t, 0.66, 0.5) + 0.008;
  const h = (t: number) => 0.2 * spindle(t, 0.64, 0.45) + 0.01;
  const skinCol = countershade('#241b18', '#15100e', { sharp: 0.6 });
  const tooth = '#bfb59b';
  const teeth: BufferGeometry[] = [];
  for (let i = 0; i < 11; i++) {
    const a = -1.05 + (i / 10) * 2.1;
    // Irregular, needle-like fangs, longest at the front.
    const len = (0.03 + (1 - Math.abs(a)) * 0.04) * (0.6 + 0.8 * Math.abs(Math.sin(i * 12.9898)));
    const ux = Math.sin(a) * 0.15;
    const uz = 0.17 + Math.cos(a) * 0.09;
    teeth.push(limb([v3(ux, -0.035, uz), v3(ux * 1.03, -0.035 - len, uz + 0.01)], 0.006, 0.0008, 4));
    teeth.push(limb([v3(ux * 1.05, -0.12, uz + 0.025), v3(ux * 1.06, -0.12 + len * 1.1, uz + 0.04)], 0.0065, 0.0008, 4));
  }
  const pect = flatFin([[0, 0.03], [0.07, -0.02], [0.06, -0.06], [0, -0.03]]).rotateZ(-1.1).translate(0.17, -0.04, 0.0);
  const b = assemble([
    [body({ length: L, width: w, height: h, center: (t) => 0.02 * t, rings: 26, radial: 16 }), skinCol],
    // Protruding lower jaw and a dark gape between the jaws.
    [sphere(0.16, [1.02, 0.38, 0.95], [0, -0.115, 0.11], 14), '#1d1513'],
    [sphere(0.13, [1, 0.32, 0.75], [0, -0.075, 0.16], 12), '#050303'],
    [merge(teeth), tooth],
    [sideFin([[-0.24, 0.02], [-0.37, 0.09], [-0.39, 0], [-0.37, -0.09], [-0.24, -0.02]]), '#1c1412'],
    [sideFin([[-0.1, 0.14], [-0.19, 0.17], [-0.22, 0.08]]), '#1c1412'],
    [pect, '#1c1412'],
    [mirror(pect), '#1c1412'],
    [limb([v3(0, 0.2, 0.1), v3(0, 0.31, 0.16), v3(0, 0.34, 0.27), v3(0, 0.31, 0.33)], 0.007, 0.004, 5), '#2a201c'],
    ...eyes(0.012, 0.11, 0.07, 0.2, '#3d3a33'),
  ]);
  return withLights(b, sphere(0.024, [1, 1, 1], [0, 0.3, 0.345], 12));
}

/** Gulper eel. Group 1 is the glowing tail organ. */
export function gulperEel() {
  const L = 2.0;
  const jaw = (t: number) => smooth(0.8, 0.93, t) * (1 - 0.55 * smooth(0.975, 1, t));
  const w = (t: number) => 0.004 + 0.02 * smooth(0.05, 0.7, t) + 0.05 * jaw(t);
  const h = (t: number) => 0.004 + 0.022 * smooth(0.05, 0.7, t) + 0.12 * jaw(t);
  const c = (t: number) => -0.06 * jaw(t);
  const b = assemble([
    [body({ length: L, width: w, height: h, center: c, rings: 60, radial: 12 }), countershade('#1b1517', '#0d0a0b')],
    [sphere(0.05, [1, 0.5, 1.6], [0, 0.0, 0.96], 10), '#0a0707'],
    ...eyes(0.007, 0.018, 0.03, 0.97, '#4a4440'),
  ]);
  return withLights(b, sphere(0.014, [1, 1, 1.6], [0, 0, -1.0], 8));
}

/** Giant squid, centred so the swim wave runs from mantle tip (+z) to tentacle clubs (-z). */
export function giantSquid() {
  const M = 2.0;
  const w = (t: number) => 0.3 * spindle(t, 0.3, 0.55) + 0.012;
  const shade = countershade('#7a2b20', '#b2604b', { sharp: 0.45 });
  const fin = flatFin([[0, 0.55], [0.48, 0.84], [0, 1.0]]);
  const parts: [BufferGeometry, string | ((p: Vector3, n: Vector3) => Color)][] = [
    [body({ length: M, width: w, height: (t) => w(t) * 0.94, rings: 28, radial: 16 }), shade],
    [fin, '#7f3125'],
    [mirror(fin), '#7f3125'],
    [sphere(0.25, [1, 0.88, 1.2], [0, 0, -1.12], 14), shade],
    [sphere(0.11, [1, 1, 1], [0.22, 0.05, -1.08], 12), '#d9cfb8'],
    [sphere(0.11, [1, 1, 1], [-0.22, 0.05, -1.08], 12), '#d9cfb8'],
    [sphere(0.07, [1, 1, 1], [0.27, 0.06, -1.07], 10), '#0d0a09'],
    [sphere(0.07, [1, 1, 1], [-0.27, 0.06, -1.07], 10), '#0d0a09'],
  ];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2;
    const long = i === 3 || i === 8;
    const len = long ? 4.2 : 1.7;
    const r = 0.17;
    const pts: Vector3[] = [];
    const n = long ? 9 : 6;
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      const spread = r * (1 + Math.sin(f * Math.PI) * 0.9) * (long ? 0.6 : 1);
      pts.push(v3(Math.cos(a) * spread, Math.sin(a) * spread - f * 0.1, -1.3 - f * len));
    }
    parts.push([limb(pts, long ? 0.035 : 0.065, long ? 0.012 : 0.008, 6), '#8a3424']);
    if (long) {
      const end = pts[pts.length - 2];
      parts.push([sphere(0.07, [1, 0.6, 3], [end.x, end.y, end.z - 0.1], 8), '#963b29']);
    }
  }
  const g = assemble(parts);
  g.translate(0, 0, 2.1);
  return g;
}

/** Deep-sea red crab (Chaceon-like). Faces +z; feet rest on y = 0. */
export function crab(color = '#b33f22', hairy = false) {
  const parts: [BufferGeometry, string][] = [];
  const shell = color;
  const legC = new Color(color).offsetHSL(0, -0.05, 0.06).getStyle();
  parts.push([sphere(0.12, [1.25, 0.42, 1], [0, 0.16, 0], 14), shell]);
  for (let s = -1; s <= 1; s += 2) {
    for (let i = 0; i < 4; i++) {
      const z = 0.05 - i * 0.045;
      const spread = 1 + i * 0.12;
      parts.push([
        limb([v3(s * 0.12, 0.15, z), v3(s * 0.27 * spread, 0.26, z - 0.02 + (i - 1.5) * 0.03), v3(s * 0.38 * spread, 0.0, z - 0.03 + (i - 1.5) * 0.07)], 0.014, 0.004, 5),
        legC,
      ]);
    }
    // Claw
    parts.push([limb([v3(s * 0.09, 0.15, 0.09), v3(s * 0.15, 0.17, 0.2), v3(s * 0.1, 0.13, 0.27)], 0.018, 0.014, 5), legC]);
    parts.push([sphere(0.035, hairy ? [1.1, 0.9, 1.8] : [0.8, 0.7, 1.4], [s * 0.1, 0.13, 0.3], 8), hairy ? '#efe9de' : shell]);
    parts.push([limb([v3(s * 0.03, 0.19, 0.11), v3(s * 0.045, 0.23, 0.13)], 0.006, 0.006, 4), shell]);
    parts.push([sphere(0.011, [1, 1, 1], [s * 0.045, 0.235, 0.13], 6), '#111']);
  }
  return assemble(parts);
}

// ---------------------------------------------------------------------------
// Abyssal and hadal zones
// ---------------------------------------------------------------------------

export function amphipod(color = '#e7dccb') {
  const L = 0.07;
  const w = (t: number) => 0.0075 * spindle(t, 0.6, 0.6) + 0.001;
  const c = (t: number) => 0.012 * Math.sin(Math.PI * t) - 0.006;
  const legs: BufferGeometry[] = [];
  for (let i = 0; i < 6; i++) {
    const z = 0.022 - i * 0.008;
    legs.push(limb([v3(0.004, c(z / L + 0.5) - 0.006, z), v3(0.008, c(z / L + 0.5) - 0.016, z - 0.004)], 0.0009, 0.0005, 3));
    legs.push(limb([v3(-0.004, c(z / L + 0.5) - 0.006, z), v3(-0.008, c(z / L + 0.5) - 0.016, z - 0.004)], 0.0009, 0.0005, 3));
  }
  return assemble([
    [body({ length: L, width: w, height: (t) => w(t) * 1.5, center: c, square: 0.75, rings: 16, radial: 8 }), countershade(color, new Color(color).offsetHSL(0, 0, -0.12).getStyle())],
    [merge(legs), color],
    [limb([v3(0.002, 0.0, 0.034), v3(0.006, 0.01, 0.05), v3(0.009, 0.014, 0.065)], 0.0007, 0.0004, 3), color],
    [limb([v3(-0.002, 0.0, 0.034), v3(-0.006, 0.01, 0.05), v3(-0.009, 0.014, 0.065)], 0.0007, 0.0004, 3), color],
  ]);
}

export function redShrimp() {
  const L = 0.16;
  const w = (t: number) => 0.013 * spindle(t, 0.62, 0.6) + 0.0015;
  const c = (t: number) => 0.012 * Math.sin(Math.PI * t * 0.9);
  const red = '#b52a1f';
  const legs: BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const z = 0.03 - i * 0.009;
    legs.push(limb([v3(0.006, -0.008, z), v3(0.014, -0.03, z + 0.006)], 0.0014, 0.0006, 3));
    legs.push(limb([v3(-0.006, -0.008, z), v3(-0.014, -0.03, z + 0.006)], 0.0014, 0.0006, 3));
  }
  return assemble([
    [body({ length: L, width: w, height: (t) => w(t) * 1.3, center: c, square: 0.8, rings: 18, radial: 10 }), countershade('#c0301f', '#e0705a')],
    [flatFin([[0, -0.075], [0.022, -0.1], [0, -0.095], [-0.022, -0.1]]), '#c94a35'],
    [merge(legs), red],
    [limb([v3(0.004, 0.006, 0.075), v3(0.02, 0.02, 0.16), v3(0.03, 0.0, 0.3)], 0.0011, 0.0004, 3), red],
    [limb([v3(-0.004, 0.006, 0.075), v3(-0.02, 0.02, 0.16), v3(-0.03, 0.0, 0.3)], 0.0011, 0.0004, 3), red],
    ...eyes(0.0045, 0.007, 0.008, 0.07, '#1a1a1a'),
  ]);
}

/** Scotoplanes sea cucumber ("sea pig"). Feet rest on y = 0. */
export function seaPig() {
  const L = 0.3;
  const w = (t: number) => 0.058 * spindle(t, 0.5, 0.4) + 0.012;
  const h = (t: number) => 0.045 * spindle(t, 0.5, 0.4) + 0.01;
  const pink = '#d9a5a7';
  const parts: [BufferGeometry, string | ((p: Vector3, n: Vector3) => Color)][] = [
    [body({ length: L, width: w, height: h, center: () => 0.07, square: 0.85, rings: 18, radial: 12 }), countershade('#dcaeb0', '#c88d92')],
  ];
  for (let i = 0; i < 5; i++) {
    const z = 0.09 - i * 0.045;
    for (const s of [-1, 1]) parts.push([limb([v3(s * 0.045, 0.05, z), v3(s * 0.06, 0.0, z + 0.005)], 0.011, 0.006, 5), pink]);
  }
  for (const s of [-1, 1]) {
    parts.push([limb([v3(s * 0.02, 0.11, 0.07), v3(s * 0.03, 0.17, 0.1), v3(s * 0.025, 0.2, 0.13)], 0.01, 0.003, 5), pink]);
    parts.push([limb([v3(s * 0.025, 0.11, 0.02), v3(s * 0.035, 0.15, 0.03)], 0.008, 0.003, 5), pink]);
  }
  return assemble(parts);
}

/** Tripod fish standing on elongated fin rays. Ray tips at y = 0; body at about y = 0.26. */
export function tripodFish() {
  const L = 0.32;
  const w = (t: number) => 0.017 * spindle(t, 0.62, 0.75) + 0.002;
  const h = (t: number) => 0.024 * spindle(t, 0.6, 0.75) + 0.002;
  const ray = '#8b8580';
  const g = assemble([
    [body({ length: L, width: w, height: h, rings: 20, radial: 10 }), countershade('#4a4540', '#6c665f')],
    [limb([v3(0.012, -0.018, 0.03), v3(0.05, -0.15, 0.06), v3(0.06, -0.26, 0.09)], 0.003, 0.0015, 4), ray],
    [limb([v3(-0.012, -0.018, 0.03), v3(-0.05, -0.15, 0.06), v3(-0.06, -0.26, 0.09)], 0.003, 0.0015, 4), ray],
    [limb([v3(0, -0.006, -0.155), v3(0, -0.13, -0.24), v3(0, -0.26, -0.29)], 0.003, 0.0015, 4), ray],
    [limb([v3(0.015, 0.005, 0.07), v3(0.05, 0.05, 0.17), v3(0.07, 0.07, 0.27)], 0.0015, 0.0008, 3), ray],
    [limb([v3(-0.015, 0.005, 0.07), v3(-0.05, 0.05, 0.17), v3(-0.07, 0.07, 0.27)], 0.0015, 0.0008, 3), ray],
    [sideFin([[-0.15, 0.004], [-0.18, 0.02], [-0.18, -0.02], [-0.15, -0.004]]), '#3a3632'],
    ...eyes(0.004, 0.012, 0.01, 0.13, '#0d0d0d'),
  ]);
  g.translate(0, 0.262, 0);
  return g;
}

/** Mariana snailfish: big soft head, tapering translucent body, continuous fins. */
export function snailfish() {
  const L = 0.42;
  const w = (t: number) => 0.05 * spindle(t, 0.8, 0.42) + 0.004;
  const h = (t: number) => 0.056 * spindle(t, 0.78, 0.42) + 0.006;
  const fin = '#e7c3c3';
  const pect = flatFin([[0, 0.02], [0.07, -0.03], [0.05, -0.08], [0, -0.03]]).rotateZ(-0.5).translate(0.04, -0.02, 0.1);
  return assemble([
    [body({ length: L, width: w, height: h, rings: 24, radial: 14 }), countershade('#f0d4d1', '#e4b6b5', { sharp: 0.5 })],
    [sideFin([[0.06, 0.068], [-0.1, 0.045], [-0.22, 0.016], [-0.245, 0], [-0.22, -0.016], [-0.1, -0.045], [0.04, -0.064]]), fin],
    [pect, fin],
    [mirror(pect), fin],
    ...eyes(0.007, 0.028, 0.02, 0.17, '#3a2a2a'),
  ]);
}

export { mirror };
