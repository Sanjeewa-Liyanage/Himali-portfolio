// Procedural anatomy toolkit for marine life: lofted bodies, fins, vertex-colour shading,
// a swimming (body-wave) material and a shared glow texture. Pure three.js, no React.
//
// Conventions: every creature faces +z (head at +z, tail at -z) so Object3D.lookAt() aims it
// along its travel direction. Units are scene metres.

import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SpriteMaterial,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------------------------------------------------------------------------
// Profiles
// ---------------------------------------------------------------------------

/**
 * Smooth spindle in 0..1 with its widest point at `peak` (0 = tail, 1 = head).
 * `blunt` < 1 rounds the ends, > 1 sharpens them.
 */
export function spindle(t: number, peak = 0.6, blunt = 1) {
  const a = Math.log(0.5) / Math.log(Math.min(Math.max(peak, 0.05), 0.95));
  const s = Math.sin(Math.PI * Math.pow(Math.min(Math.max(t, 0), 1), a));
  return Math.pow(Math.max(s, 0), blunt);
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

export interface BodySpec {
  length: number;
  /** Half-width (x) at t, 0 = tail .. 1 = head. */
  width: (t: number) => number;
  /** Half-height (y) at t. */
  height: (t: number) => number;
  /** Vertical centre offset at t. */
  center?: (t: number) => number;
  /** Lateral (x) centre offset at t, for bent bodies. */
  side?: (t: number) => number;
  /** Cross-section squareness: 1 = ellipse, < 1 = boxier. */
  square?: number;
  rings?: number;
  radial?: number;
}

/** Lofted body along z: elliptical cross-sections from tail (-z) to head (+z). */
export function body(spec: BodySpec) {
  const rings = spec.rings ?? 28;
  const radial = spec.radial ?? 14;
  const sq = spec.square ?? 1;
  const positions: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rings; r++) {
    const t = r / rings;
    const z = (t - 0.5) * spec.length;
    const w = Math.max(spec.width(t), 0.0008);
    const h = Math.max(spec.height(t), 0.0008);
    const cy = spec.center?.(t) ?? 0;
    const cx = spec.side?.(t) ?? 0;
    for (let k = 0; k < radial; k++) {
      const a = (k / radial) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const x = Math.sign(c) * Math.pow(Math.abs(c), sq) * w;
      const y = Math.sign(s) * Math.pow(Math.abs(s), sq) * h;
      positions.push(cx + x, cy + y, z);
    }
  }
  for (let r = 0; r < rings; r++) {
    for (let k = 0; k < radial; k++) {
      const a = r * radial + k;
      const b = r * radial + ((k + 1) % radial);
      const c = (r + 1) * radial + k;
      const d = (r + 1) * radial + ((k + 1) % radial);
      // Counter-clockwise seen from outside, so normals point outward.
      index.push(a, b, c, b, d, c);
    }
  }
  // Caps
  const tailCenter = positions.length / 3;
  positions.push(spec.side?.(0) ?? 0, spec.center?.(0) ?? 0, -spec.length / 2);
  const headCenter = tailCenter + 1;
  positions.push(spec.side?.(1) ?? 0, spec.center?.(1) ?? 0, spec.length / 2);
  for (let k = 0; k < radial; k++) {
    const k2 = (k + 1) % radial;
    index.push(tailCenter, k2, k);
    index.push(headCenter, rings * radial + k, rings * radial + k2);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/** Flat fin in the body's vertical plane (yz). Points are [along body z, up y]. */
export function sideFin(points: [number, number][], x = 0) {
  const g = new ShapeGeometry(shape(points));
  g.rotateY(-Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

/** Flat fin in the horizontal plane (xz). Points are [sideways x, along body z]. */
export function flatFin(points: [number, number][]) {
  const g = new ShapeGeometry(shape(points));
  g.rotateX(Math.PI / 2);
  return g;
}

function shape(points: [number, number][]) {
  const s = new Shape();
  points.forEach(([u, v], i) => (i === 0 ? s.moveTo(u, v) : s.lineTo(u, v)));
  s.closePath();
  return s;
}

export function sphere(r: number, scale: [number, number, number] = [1, 1, 1], at: [number, number, number] = [0, 0, 0], seg = 10) {
  const g = new SphereGeometry(r, seg, Math.max(4, Math.round(seg * 0.7)));
  g.scale(...scale);
  g.translate(...at);
  return g;
}

/** Cylinder from point a to point b. */
export function rod(a: Vector3, b: Vector3, r0: number, r1 = r0, seg = 6) {
  const len = a.distanceTo(b);
  const g = new CylinderGeometry(r1, r0, len, seg, 1, false);
  g.translate(0, len / 2, 0);
  const dir = b.clone().sub(a).normalize();
  const up = new Vector3(0, 1, 0);
  const axis = up.clone().cross(dir);
  const angle = Math.acos(Math.min(Math.max(up.dot(dir), -1), 1));
  if (axis.lengthSq() > 1e-8) g.applyQuaternion(new Quaternion().setFromAxisAngle(axis.normalize(), angle));
  else if (dir.y < 0) g.rotateX(Math.PI);
  g.translate(a.x, a.y, a.z);
  return g;
}

/** A thin tapered limb following a list of points (arms, legs, antennae, fin rays). */
export function limb(points: Vector3[], r0: number, r1: number, seg = 5) {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const f0 = i / (points.length - 1);
    const f1 = (i + 1) / (points.length - 1);
    parts.push(rod(points[i], points[i + 1], r0 + (r1 - r0) * f0, r0 + (r1 - r0) * f1, seg));
    if (i > 0) parts.push(sphere(r0 + (r1 - r0) * f0, [1, 1, 1], [points[i].x, points[i].y, points[i].z], 5));
  }
  return merge(parts);
}

export function cone(r: number, h: number, seg = 6) {
  return new ConeGeometry(r, h, seg);
}

// ---------------------------------------------------------------------------
// Colour and merging
// ---------------------------------------------------------------------------

export type Painter = Color | string | ((p: Vector3, n: Vector3) => Color);

/** Writes vertex colours. Accepts a flat colour or a function of position and normal. */
export function paint(g: BufferGeometry, painter: Painter) {
  const pos = g.attributes.position;
  if (!g.attributes.normal) g.computeVertexNormals();
  const nor = g.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const p = new Vector3();
  const n = new Vector3();
  const flat = typeof painter === 'function' ? null : new Color(painter);
  for (let i = 0; i < pos.count; i++) {
    let c: Color;
    if (flat) c = flat;
    else {
      p.fromBufferAttribute(pos, i);
      n.fromBufferAttribute(nor, i);
      c = (painter as (p: Vector3, n: Vector3) => Color)(p, n);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

/**
 * Classic counter-shading: dark back, pale belly, with an optional sharp line (sharks)
 * and lateral stripes.
 */
export function countershade(back: string, belly: string, opts: { line?: number; sharp?: number; mid?: string } = {}) {
  const b = new Color(back);
  const l = new Color(belly);
  const m = opts.mid ? new Color(opts.mid) : null;
  const sharp = opts.sharp ?? 0.35;
  const out = new Color();
  return (p: Vector3, n: Vector3) => {
    const k = smooth(-sharp, sharp, n.y + (opts.line ?? 0));
    out.copy(l).lerp(b, k);
    if (m) out.lerp(m, Math.max(0, 1 - Math.abs(n.y) * 3) * 0.6);
    return out;
  };
}

/** Merges geometries after normalising attributes (position, normal, color). */
export function merge(parts: BufferGeometry[], groups = false) {
  const prepared = parts.map((g) => {
    const geo = g;
    if (!geo.index) {
      const idx: number[] = [];
      for (let i = 0; i < geo.attributes.position.count; i++) idx.push(i);
      geo.setIndex(idx);
    }
    if (!geo.attributes.normal) geo.computeVertexNormals();
    for (const name of Object.keys(geo.attributes)) {
      if (name !== 'position' && name !== 'normal' && name !== 'color') geo.deleteAttribute(name);
    }
    return geo;
  });
  const hasColor = prepared.some((g) => g.attributes.color);
  if (hasColor) prepared.forEach((g) => !g.attributes.color && paint(g, '#ffffff'));
  const merged = mergeGeometries(prepared, groups);
  if (!merged) throw new Error('Could not merge creature geometry');
  return merged;
}

/** Paints a list of [geometry, painter] pairs and merges them. */
export function assemble(parts: [BufferGeometry, Painter][]) {
  return merge(parts.map(([g, p]) => paint(g, p)));
}

/** Combines a body geometry and a light-organ geometry into one with two material groups. */
export function withLights(bodyGeo: BufferGeometry, lights: BufferGeometry) {
  paint(lights, '#ffffff');
  return merge([bodyGeo, lights], true);
}

// ---------------------------------------------------------------------------
// Swimming material
// ---------------------------------------------------------------------------

/** Shared clock for every swimming shader. Updated once per frame by MarineLife. */
export const swimClock = { value: 0 };

export interface SwimOptions {
  /** Body length (z extent). */
  length: number;
  /** Max lateral displacement at the tail. */
  amp: number;
  /** Spatial frequency of the body wave (radians per metre). */
  freq: number;
  /** Temporal speed of the wave (radians per second). */
  speed: number;
  /** 'x' = fish (side to side), 'y' = cetaceans (up and down). */
  axis?: 'x' | 'y';
  /** Fraction of the body (from the head) that stays rigid. */
  rigid?: number;
  /** Per-instance phase attribute (aPhase) on instanced meshes. */
  instanced?: boolean;
}

/** Adds a travelling body wave to any built-in material. */
export function swim<M extends Material>(material: M, o: SwimOptions): M {
  const axis = o.axis === 'y' ? 'y' : 'x';
  const half = o.length / 2;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSwimTime = swimClock;
    shader.uniforms.uSwimPhase = { value: material.userData.phase ?? 0 };
    material.userData.shader = shader;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSwimTime;
        uniform float uSwimPhase;
        ${o.instanced ? 'attribute float aPhase;' : ''}`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        {
          float ph = uSwimPhase${o.instanced ? ' + aPhase' : ''};
          float s = clamp((${half.toFixed(4)} - position.z) / ${o.length.toFixed(4)}, 0.0, 1.0);
          s = max(0.0, (s - ${(o.rigid ?? 0.25).toFixed(3)}) / ${(1 - (o.rigid ?? 0.25)).toFixed(3)});
          float w = sin(position.z * ${o.freq.toFixed(3)} + uSwimTime * ${o.speed.toFixed(3)} + ph);
          transformed.${axis} += w * ${o.amp.toFixed(4)} * (0.2 + s * s);
        }`,
      );
  };
  material.customProgramCacheKey = () => `swim:${axis}:${o.length}:${o.amp}:${o.freq}:${o.speed}:${o.rigid}:${o.instanced}`;
  return material;
}

export interface SkinOptions {
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  side?: 'front';
}

/** Vertex-coloured skin material. */
export function skin(o: SkinOptions = {}) {
  const m = new MeshStandardMaterial({
    vertexColors: true,
    roughness: o.roughness ?? 0.55,
    metalness: o.metalness ?? 0.1,
    emissive: o.emissive ?? '#000000',
    emissiveIntensity: o.emissiveIntensity ?? 1,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity ?? 1,
    // Fins are single planes, so creature skins are double sided.
    side: o.side === 'front' ? 0 : 2,
  });
  if (m.transparent) m.depthWrite = false;
  return m;
}

/** Unlit light-organ material (photophores, lures). */
export function photophore(color: string) {
  return new MeshBasicMaterial({ color, toneMapped: false });
}

// ---------------------------------------------------------------------------
// Glow
// ---------------------------------------------------------------------------

let glowTex: CanvasTexture | null = null;

/** Soft radial glow used for bioluminescent halos. */
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  glowTex = new CanvasTexture(c);
  glowTex.colorSpace = SRGBColorSpace;
  return glowTex;
}

export function glowMaterial(color: string, opacity = 0.9) {
  return new SpriteMaterial({
    map: glowTexture(),
    color,
    transparent: true,
    opacity,
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
    toneMapped: false,
  });
}

export const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
