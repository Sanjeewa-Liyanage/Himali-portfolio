'use client';

// Epipelagic (sunlight) zone, 0–200 m: sardine bait ball hunted by tuna, a dolphin pod,
// a great white circling the shark cage, moon jellies, a humpback overhead, a coral
// pinnacle with blue chromis, and drifting phytoplankton.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  LineBasicMaterial,
  MeshStandardMaterial,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { Rock } from '../Ocean';
import { fbm, seeded } from '../noise';
import { assemble, limb, merge, rod, skin, sphere, swim, v3, type Painter } from './anatomy';
import { drift, lifeTime, orbit, School, shown, type Path } from './motion';
import { chromis, dolphin, greatWhite, humpback, sardine, tuna } from './species';

export interface Quality {
  /** 0 = low effects, 1 = mobile, 2 = full. */
  level: 0 | 1 | 2;
}
export const count = (q: Quality, full: number) => Math.max(1, Math.round(full * [0.35, 0.6, 1][q.level]));

const BAIT: [number, number, number] = [-8, -7, -8];
const REEF_A: [number, number, number] = [-6, -10.4, -4.2];
const REEF_B: [number, number, number] = [7.6, -12, -14];

export function SunlightLife({ q }: { q: Quality }) {
  return (
    <>
      <BaitBall q={q} />
      <Tuna />
      <Dolphins />
      <Shark />
      <Whale />
      <MoonJellies q={q} />
      <Rock position={REEF_A} radius={2.6} height={6} seed={61} taper={0.82} />
      <CoralReef center={REEF_A} radius={2.1} seed={4} />
      <CoralReef center={REEF_B} radius={2.2} seed={9} />
      <ReefFish q={q} />
      <Phytoplankton count={q.level === 2 ? 1400 : q.level === 1 ? 800 : 400} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Fish and mammals
// ---------------------------------------------------------------------------

function BaitBall({ q }: { q: Quality }) {
  const n = count(q, 150);
  const geometry = useMemo(() => sardine(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.78, roughness: 0.26 }), { length: 0.29, amp: 0.012, freq: 30, speed: 24, instanced: true, rigid: 0.3 }),
    [],
  );
  // Sardines mill in a rotating torus, the classic defensive bait ball.
  const path: Path = (i, t, o, out) => {
    const dir = i % 9 === 0 ? -1 : 1;
    const a = dir * t * (0.75 + o.b * 0.35) + o.a * Math.PI * 2;
    const r = 0.5 + o.c * 1.1;
    const sway = Math.sin(t * 0.13) * 0.8;
    out.set(
      BAIT[0] + sway + Math.cos(a) * r,
      BAIT[1] + (o.d - 0.5) * 1.6 * (1.2 - o.c * 0.5) + Math.sin(a * 2 + o.e * 6) * 0.12,
      BAIT[2] + Math.sin(a) * r * 0.85,
    );
  };
  return <School geometry={geometry} material={material} count={n} seed={3} path={path} scale={[0.85, 1.15]} lead={0.06} />;
}

function Tuna() {
  const geometry = useMemo(() => tuna(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.62, roughness: 0.32 }), { length: 1.1, amp: 0.05, freq: 6, speed: 13, instanced: true, rigid: 0.45 }),
    [],
  );
  const path = useMemo(() => orbit([BAIT[0], BAIT[1] - 0.2, BAIT[2]], 4.3, 3.0, 0.3, 0.4, 1.8), []);
  return <School geometry={geometry} material={material} count={5} seed={12} path={path} scale={[0.85, 1.2]} bank={2} />;
}

function Dolphins() {
  const geometry = useMemo(() => dolphin(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.15, roughness: 0.38 }), { length: 2.0, amp: 0.07, freq: 3, speed: 7, axis: 'y', instanced: true, rigid: 0.4 }),
    [],
  );
  // A pod travelling across the upper water column, rising and diving as they porpoise.
  const path: Path = (i, t, o, out) => {
    const span = 52;
    const x = -26 + ((t * 1.7 + i * 1.6 + o.a * 0.8) % span);
    out.set(x, -2.6 + Math.sin(x * 0.32 + i * 0.9) * 1.2, -12.5 + i * 1.1 + o.c * 0.6);
  };
  return <School geometry={geometry} material={material} count={3} seed={21} path={path} scale={[0.9, 1.05]} />;
}

function Shark() {
  const geometry = useMemo(() => greatWhite(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.08, roughness: 0.55 }), { length: 2.9, amp: 0.11, freq: 2.6, speed: 4.6, instanced: true, rigid: 0.35 }),
    [],
  );
  // Slow patrol loop around the surface station's cage.
  const path = useMemo(() => orbit([6.4, -8.6, -6.6], 6.2, 3.6, 0.11, 0, 0.6), []);
  return <School geometry={geometry} material={material} count={1} seed={5} path={path} bank={3} lead={0.3} />;
}

function Whale() {
  const geometry = useMemo(() => humpback(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.05, roughness: 0.7 }), { length: 12, amp: 0.32, freq: 0.5, speed: 1.3, axis: 'y', instanced: true, rigid: 0.4 }),
    [],
  );
  const path: Path = (_i, t, _o, out) => {
    out.set(-70 + ((t * 0.85) % 140), -5.5 + Math.sin(t * 0.05) * 1.4, -34);
  };
  return <School geometry={geometry} material={material} count={1} seed={8} path={path} lead={0.6} />;
}

function ReefFish({ q }: { q: Quality }) {
  const n = count(q, 36);
  const geometry = useMemo(() => chromis(), []);
  const material = useMemo(
    () => swim(skin({ metalness: 0.3, roughness: 0.4 }), { length: 0.13, amp: 0.008, freq: 40, speed: 22, instanced: true }),
    [],
  );
  const a = useMemo(() => drift([REEF_A[0], REEF_A[1] + 0.9, REEF_A[2]], [2.2, 0.55, 1.8], 0.22), []);
  const b = useMemo(() => drift([REEF_B[0], REEF_B[1] + 0.9, REEF_B[2]], [2.4, 0.55, 1.8], 0.22), []);
  const path: Path = (i, t, o, out) => (i % 2 ? a : b)(i, t, o, out);
  return <School geometry={geometry} material={material} count={n} seed={44} path={path} scale={[0.8, 1.25]} lead={0.2} />;
}

// ---------------------------------------------------------------------------
// Moon jellyfish (Aurelia aurita)
// ---------------------------------------------------------------------------

const JELLIES: { p: [number, number, number]; r: number }[] = [
  { p: [-2.2, -5.2, -4.5], r: 0.34 },
  { p: [3.2, -8.4, -8.6], r: 0.42 },
  { p: [-4.8, -9.8, -2.6], r: 0.28 },
  { p: [9.2, -4.2, -10.5], r: 0.4 },
  { p: [1.2, -11, -11.5], r: 0.36 },
  { p: [-11, -3.4, -11], r: 0.44 },
];

function MoonJellies({ q }: { q: Quality }) {
  const list = JELLIES.slice(0, q.level === 0 ? 3 : JELLIES.length);
  const parts = useMemo(() => {
    const bell = new SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI * 0.45);
    bell.scale(1, 0.5, 1);
    const bellMat = new MeshStandardMaterial({
      color: '#d6ecf4',
      emissive: '#6d9cb0',
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.32,
      side: DoubleSide,
      depthWrite: false,
    });
    // Four horseshoe gonads seen through the bell.
    const gonads = merge(
      [0, 1, 2, 3].map((k) => {
        const g = new TorusGeometry(0.17, 0.035, 6, 18, Math.PI * 1.5);
        g.rotateX(Math.PI / 2);
        g.rotateY((k * Math.PI) / 2 + Math.PI / 4);
        g.translate(Math.cos((k * Math.PI) / 2) * 0.24, 0.3, Math.sin((k * Math.PI) / 2) * 0.24);
        return g;
      }),
    );
    const gonadMat = new MeshStandardMaterial({ color: '#d99bbd', emissive: '#7a3a5c', emissiveIntensity: 0.3, transparent: true, opacity: 0.7, depthWrite: false });
    // Fine marginal tentacles and four frilly oral arms.
    const lines: number[] = [];
    for (let k = 0; k < 96; k++) {
      const a = (k / 96) * Math.PI * 2;
      const x = Math.cos(a) * 0.985;
      const z = Math.sin(a) * 0.985;
      lines.push(x, 0.02, z, x * 1.02, -0.35 - (k % 3) * 0.06, z * 1.02);
    }
    const fringe = new BufferGeometry();
    fringe.setAttribute('position', new BufferAttribute(new Float32Array(lines), 3));
    const fringeMat = new LineBasicMaterial({ color: '#d9eef6', transparent: true, opacity: 0.35, depthWrite: false });
    const arms = merge(
      [0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2;
        return limb([v3(0, 0.15, 0), v3(Math.cos(a) * 0.12, -0.25, Math.sin(a) * 0.12), v3(Math.cos(a) * 0.18, -0.65, Math.sin(a) * 0.18)], 0.05, 0.015, 6);
      }),
    );
    return { bell, bellMat, gonads, gonadMat, fringe, fringeMat, arms };
  }, []);
  const refs = useRef<(Group | null)[]>([]);

  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    list.forEach((j, i) => {
      const g = refs.current[i];
      if (!g) return;
      const ph = i * 1.7;
      const pulse = Math.sin(t * 1.5 + ph);
      // Contract (narrow and tall), then relax; drift upward a little on each stroke.
      g.scale.set(j.r * (1 - pulse * 0.08), j.r * (1 + pulse * 0.12), j.r * (1 - pulse * 0.08));
      g.position.set(j.p[0] + Math.sin(t * 0.07 + ph) * 0.8, j.p[1] + Math.sin(t * 0.11 + ph) * 0.7, j.p[2] + Math.cos(t * 0.06 + ph) * 0.6);
      g.rotation.set(Math.sin(t * 0.2 + ph) * 0.15, t * 0.05, Math.cos(t * 0.17 + ph) * 0.12);
    });
  });

  return (
    <>
      {list.map((j, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={j.p}>
          <mesh geometry={parts.bell} material={parts.bellMat} renderOrder={2} />
          <mesh geometry={parts.gonads} material={parts.gonadMat} renderOrder={1} />
          <mesh geometry={parts.arms} material={parts.bellMat} renderOrder={2} />
          <lineSegments geometry={parts.fringe} material={parts.fringeMat} />
        </group>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Coral reef
// ---------------------------------------------------------------------------

function staghorn(rnd: () => number, base: Vector3, out: [BufferGeometry, Painter][]) {
  const tan = new Color('#a0703f');
  const tip = new Color('#ead7b4');
  const painter = (p: Vector3) => tan.clone().lerp(tip, Math.min(1, Math.max(0, (p.y - base.y) / 0.9)));
  const grow = (p: Vector3, dir: Vector3, len: number, r: number, depth: number) => {
    const end = p.clone().addScaledVector(dir, len);
    out.push([rod(p, end, r, r * 0.72, 5), painter]);
    if (depth <= 0) {
      out.push([sphere(r * 0.75, [1, 1, 1], [end.x, end.y, end.z], 5), tip]);
      return;
    }
    const kids = 2 + (rnd() < 0.4 ? 1 : 0);
    for (let k = 0; k < kids; k++) {
      const d = dir.clone().add(v3((rnd() - 0.5) * 1.1, 0.25 + rnd() * 0.3, (rnd() - 0.5) * 1.1)).normalize();
      grow(end, d, len * (0.7 + rnd() * 0.2), r * 0.72, depth - 1);
    }
  };
  for (let k = 0; k < 3; k++) {
    grow(base, v3((rnd() - 0.5) * 0.8, 1, (rnd() - 0.5) * 0.8).normalize(), 0.22 + rnd() * 0.1, 0.035, 3);
  }
}

function brainCoral(rnd: () => number, base: Vector3, out: [BufferGeometry, Painter][]) {
  const r = 0.25 + rnd() * 0.2;
  const g = new SphereGeometry(r, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const pos = g.attributes.position;
  const p = new Vector3();
  const seed = rnd() * 50;
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    // Meandering grooves.
    const n = fbm(p.x * 6 + seed, p.y * 6, p.z * 6, 2);
    const groove = Math.abs(Math.sin((p.x * 3 + n * 2.4) * 9)) * 0.05;
    p.multiplyScalar(1 - groove);
    pos.setXYZ(i, p.x, p.y * 0.92, p.z);
  }
  g.computeVertexNormals();
  g.translate(base.x, base.y - r * 0.12, base.z);
  const a = new Color('#6e6236');
  const b = new Color('#a39457');
  out.push([g, (q: Vector3, n: Vector3) => a.clone().lerp(b, Math.max(0, n.y) * 0.4 + (Math.sin(q.x * 70) * 0.5 + 0.5) * 0.3)]);
}

function seaFan(rnd: () => number, base: Vector3, out: [BufferGeometry, Painter][]) {
  const color = rnd() < 0.5 ? '#8c3d86' : '#c0485a';
  const yaw = rnd() * Math.PI;
  const parts: BufferGeometry[] = [];
  const grow = (p: Vector3, a: number, len: number, depth: number) => {
    const dir = v3(Math.cos(yaw) * Math.sin(a), Math.cos(a), Math.sin(yaw) * Math.sin(a));
    const end = p.clone().addScaledVector(dir, len);
    parts.push(rod(p, end, 0.008 + depth * 0.003, 0.006 + depth * 0.003, 3));
    if (depth <= 0) return;
    grow(end, a - 0.35 - rnd() * 0.2, len * 0.82, depth - 1);
    grow(end, a + 0.35 + rnd() * 0.2, len * 0.82, depth - 1);
  };
  grow(base, 0, 0.16, 5);
  out.push([merge(parts), color]);
}

function tubeSponges(rnd: () => number, base: Vector3, out: [BufferGeometry, Painter][]) {
  const color = rnd() < 0.5 ? '#c7672f' : '#7d4c9a';
  for (let k = 0; k < 4; k++) {
    const h = 0.25 + rnd() * 0.35;
    const r = 0.05 + rnd() * 0.03;
    const g = new CylinderGeometry(r, r * 0.8, h, 10, 1, true);
    g.rotateZ((rnd() - 0.5) * 0.4);
    g.translate(base.x + (rnd() - 0.5) * 0.2, base.y + h / 2, base.z + (rnd() - 0.5) * 0.2);
    out.push([g, color]);
  }
}

function anemone(rnd: () => number, base: Vector3, out: [BufferGeometry, Painter][]) {
  const color = ['#d86d8c', '#e0a04a', '#8fd0c0'][Math.floor(rnd() * 3)];
  out.push([sphere(0.07, [1, 0.6, 1], [base.x, base.y + 0.03, base.z], 8), '#7a3b48']);
  const parts: BufferGeometry[] = [];
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2;
    const p0 = v3(base.x + Math.cos(a) * 0.05, base.y + 0.06, base.z + Math.sin(a) * 0.05);
    const p1 = v3(base.x + Math.cos(a) * 0.12, base.y + 0.16 + rnd() * 0.04, base.z + Math.sin(a) * 0.12);
    parts.push(limb([p0, p1], 0.01, 0.004, 4));
  }
  out.push([merge(parts), color]);
}

function CoralReef({ center, radius, seed }: { center: [number, number, number]; radius: number; seed: number }) {
  const geometry = useMemo(() => {
    const rnd = seeded(seed * 97 + 13);
    const out: [BufferGeometry, Painter][] = [];
    const makers = [staghorn, brainCoral, seaFan, tubeSponges, anemone, staghorn, brainCoral, seaFan];
    const items = 22;
    for (let i = 0; i < items; i++) {
      const a = i * 2.39996 + rnd() * 0.4;
      const r = Math.sqrt((i + 0.5) / items) * radius;
      const base = v3(center[0] + Math.cos(a) * r, center[1] - 0.08, center[2] + Math.sin(a) * r * 0.9);
      makers[i % makers.length](rnd, base, out);
    }
    return assemble(out);
  }, [center, radius, seed]);
  const material = useMemo(() => skin({ roughness: 0.85, metalness: 0 }), []);
  return <mesh geometry={geometry} material={material} />;
}

// ---------------------------------------------------------------------------
// Phytoplankton: fine green-gold motes concentrated just below the surface
// ---------------------------------------------------------------------------

function Phytoplankton({ count: n }: { count: number }) {
  const ref = useRef<Points>(null);
  const { geometry, material } = useMemo(() => {
    const rnd = seeded(5);
    const positions = new Float32Array(n * 3);
    const seeds = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      positions[i * 3] = (rnd() - 0.5) * 44;
      positions[i * 3 + 1] = -Math.pow(rnd(), 1.6) * 13 - 0.3;
      positions[i * 3 + 2] = -24 + rnd() * 32;
      seeds[i] = rnd();
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('aSeed', new BufferAttribute(seeds, 1));
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixel;
        attribute float aSeed;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * 0.15 + aSeed * 40.0) * 0.4;
          p.y += sin(uTime * 0.11 + aSeed * 17.0) * 0.25;
          p.z += cos(uTime * 0.13 + aSeed * 29.0) * 0.4;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(-mv.z, 0.4);
          gl_PointSize = uPixel * (0.8 + aSeed * 1.4) * (5.0 / dist);
          vAlpha = clamp(1.0 - dist / 26.0, 0.0, 1.0) * (0.12 + 0.18 * clamp(1.0 + p.y / 6.0, 0.0, 1.0));
          vSeed = aSeed;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vSeed;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          vec3 c = mix(vec3(0.55, 0.85, 0.45), vec3(0.85, 0.8, 0.45), vSeed);
          gl_FragColor = vec4(c, vAlpha * (1.0 - r * 2.0));
        }`,
    });
    return { geometry: g, material: m };
  }, [n]);

  useFrame((state) => {
    const p = ref.current;
    if (!p || !shown(p)) return;
    const u = (p.material as ShaderMaterial).uniforms;
    u.uTime.value = lifeTime(state.clock.elapsedTime);
    u.uPixel.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3;
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

