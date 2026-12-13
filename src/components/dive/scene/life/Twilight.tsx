'use client';

// Mesopelagic (twilight) zone, 200–1,000 m: lanternfish schools making their daily vertical
// migration, mirror-sided hatchetfish, swarms of bristlemouths, firefly squid with blinking
// photophores, krill and comb jellies with shimmering comb rows.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
} from 'three';
import { photophore, skin, swim } from './anatomy';
import { drift, lifeTime, School, shown, type Path } from './motion';
import { bristlemouth, hatchetfish, krill, lanternfish, squid } from './species';
import { count, type Quality } from './Sunlight';

export function TwilightLife({ q }: { q: Quality }) {
  return (
    <>
      <Lanternfish q={q} />
      <Hatchetfish q={q} />
      <Bristlemouths q={q} />
      <Squid />
      <Krill q={q} />
      <CombJellies q={q} />
    </>
  );
}

const LANTERN_GLOW = { color: '#62d6ff', size: 0.24, twinkle: 0.6, strength: 1.1 };
const BRISTLE_GLOW = { color: '#4aa8ff', size: 0.1, twinkle: 0.9, strength: 0.9 };
const HATCHET_GLOW = { color: '#8fe9ff', size: 0.14, twinkle: 0.3, strength: 0.9 };
const SQUID_GLOW = { color: '#5ab8ff', size: 0.45, twinkle: 0.7, strength: 1 };

/** Body + photophore materials for a two-group creature geometry. */
function lit(body: MeshStandardMaterial, glow: MeshBasicMaterial, o: Parameters<typeof swim>[1]) {
  return [swim(body, o), swim(glow, o)];
}

function Lanternfish({ q }: { q: Quality }) {
  const n = count(q, 90);
  const geometry = useMemo(() => lanternfish(), []);
  const material = useMemo(
    () => lit(skin({ metalness: 0.55, roughness: 0.35 }), photophore('#6fdcff'), { length: 0.2, amp: 0.01, freq: 34, speed: 26, instanced: true }),
    [],
  );
  // Two schools on looping paths, slowly rising and sinking: the diel vertical migration.
  const path: Path = (i, t, o, out) => {
    const second = i % 2 === 1;
    const c = second ? [-2, -21.2, -3.2] : [5.6, -15.5, -0.5];
    const dir = second ? -1 : 1;
    const a = dir * t * 0.32 * (0.92 + o.b * 0.16) + o.a * 1.4;
    const r = 0.75 + o.c * 0.5;
    const migrate = Math.sin(t * 0.04 + (second ? 2 : 0)) * 2.2;
    const rx = second ? 5.2 : 3.8;
    const rz = second ? 2.2 : 2.4;
    out.set(c[0] + Math.cos(a) * rx * r, c[1] + migrate * (second ? 0.5 : 1) + (o.d - 0.5) * 1.3, c[2] + Math.sin(a) * rz * r);
  };
  return <School geometry={geometry} material={material} count={n} seed={31} path={path} scale={[0.85, 1.2]} lead={0.08} glow={LANTERN_GLOW} />;
}

function Hatchetfish({ q }: { q: Quality }) {
  const n = count(q, 16);
  const geometry = useMemo(() => hatchetfish(), []);
  const material = useMemo(
    () => lit(skin({ metalness: 0.95, roughness: 0.18 }), photophore('#8fe9ff'), { length: 0.12, amp: 0.004, freq: 40, speed: 14, instanced: true }),
    [],
  );
  const path = useMemo(() => drift([-7, -16.5, -3], [2.2, 0.8, 1.6], 0.1), []);
  // Hatchetfish hover with their bodies level; keep them from pitching with the drift.
  return (
    <School
      geometry={geometry}
      material={material}
      count={n}
      seed={33}
      path={path}
      scale={[0.9, 1.3]}
      lead={0.4}
      glow={HATCHET_GLOW}
      post={(_i, _t, _o, obj) => {
        obj.rotation.reorder('YXZ');
        obj.rotation.x *= 0.15;
        obj.rotation.z = 0;
      }}
    />
  );
}

function Bristlemouths({ q }: { q: Quality }) {
  const n = count(q, 110);
  const geometry = useMemo(() => bristlemouth(), []);
  const material = useMemo(
    () => lit(skin({ metalness: 0.2, roughness: 0.6 }), photophore('#4fb0ff'), { length: 0.1, amp: 0.004, freq: 60, speed: 20, instanced: true }),
    [],
  );
  const path = useMemo(() => drift([1, -22.5, -6], [10, 4.5, 5.5], 0.05), []);
  return <School geometry={geometry} material={material} count={n} seed={35} path={path} scale={[0.8, 1.3]} lead={0.5} glow={BRISTLE_GLOW} />;
}

function Squid() {
  const geometry = useMemo(() => squid(1.3), []);
  const material = useMemo(
    () => lit(skin({ metalness: 0.1, roughness: 0.4, opacity: 0.92 }), photophore('#5ab8ff'), { length: 0.65, amp: 0.012, freq: 10, speed: 4, instanced: true, rigid: 0.55 }),
    [],
  );
  const glow = material[1] as MeshBasicMaterial;
  // Jet propulsion: progress along the loop surges with each mantle contraction.
  const path: Path = (i, t, o, out) => {
    const jet = t * 0.22 + Math.sin(t * 2.1 + i * 1.3) * 0.05;
    const a = jet * (0.9 + o.b * 0.2) + i * 1.6;
    out.set(4.8 + Math.cos(a) * 3.2, -21.5 + Math.sin(t * 0.3 + i) * 0.8 + (o.c - 0.5) * 2, -3.5 + Math.sin(a) * 2.2);
  };
  const base = useMemo(() => new Color('#5ab8ff'), []);
  useFrame((state) => {
    const t = lifeTime(state.clock.elapsedTime);
    // Firefly squid flicker their photophores.
    const k = 0.55 + 0.45 * Math.pow(Math.abs(Math.sin(t * 0.9)), 0.4) * (0.8 + 0.2 * Math.sin(t * 13));
    glow.color.copy(base).multiplyScalar(k);
  });
  return <School geometry={geometry} material={material} count={4} seed={37} path={path} scale={[0.85, 1.15]} lead={0.25} glow={SQUID_GLOW} />;
}

function Krill({ q }: { q: Quality }) {
  const n = count(q, 90);
  const geometry = useMemo(() => krill(), []);
  const material = useMemo(
    () => swim(skin({ roughness: 0.5, opacity: 0.85, emissive: '#3a1408', emissiveIntensity: 0.4 }), { length: 0.07, amp: 0.002, freq: 80, speed: 30, instanced: true }),
    [],
  );
  const path = useMemo(() => drift([-1, -23, -6.5], [6, 2, 3], 0.12), []);
  return <School geometry={geometry} material={material} count={n} seed={39} path={path} scale={[0.9, 1.5]} lead={0.3} />;
}

// ---------------------------------------------------------------------------
// Comb jellies (ctenophores)
// ---------------------------------------------------------------------------

const COMBS: { p: [number, number, number]; s: number }[] = [
  { p: [-4.6, -14.5, -1.6], s: 1 },
  { p: [6.2, -27, -2.2], s: 1.2 },
  { p: [-8.2, -22, -8.8], s: 0.9 },
  { p: [3.1, -15.8, -6.2], s: 0.8 },
  { p: [9.6, -24, -6.8], s: 1.1 },
];

/** Eight comb rows as thin ribbons over the body, coloured by a travelling rainbow. */
function combRows() {
  const rows = 8;
  const steps = 24;
  const pos: number[] = [];
  const along: number[] = [];
  const row: number[] = [];
  const idx: number[] = [];
  const width = 0.07;
  for (let r = 0; r < rows; r++) {
    const phi = (r / rows) * Math.PI * 2;
    const base = pos.length / 3;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const th = 0.22 * Math.PI + f * 0.6 * Math.PI;
      for (const side of [-1, 1]) {
        const p = phi + side * width;
        const rr = 1.03;
        pos.push(Math.sin(th) * Math.cos(p) * rr, Math.cos(th) * rr, Math.sin(th) * Math.sin(p) * rr);
        along.push(f);
        row.push(r);
      }
    }
    for (let s = 0; s < steps; s++) {
      const a = base + s * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('aAlong', new BufferAttribute(new Float32Array(along), 1));
  g.setAttribute('aRow', new BufferAttribute(new Float32Array(row), 1));
  g.setIndex(idx);
  return g;
}

function CombJellies({ q }: { q: Quality }) {
  const list = COMBS.slice(0, q.level === 0 ? 2 : COMBS.length);
  const refs = useRef<(Group | null)[]>([]);
  const parts = useMemo(() => {
    const bodyGeo = new SphereGeometry(1, 24, 16);
    const bodyMat = new MeshStandardMaterial({
      color: '#dff4ff',
      emissive: '#7fb7cc',
      emissiveIntensity: 0.18,
      roughness: 0.1,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: DoubleSide,
    });
    const rows = combRows();
    const rowMat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        attribute float aAlong;
        attribute float aRow;
        varying float vAlong;
        varying float vRow;
        varying float vFade;
        void main() {
          vAlong = aAlong;
          vRow = aRow;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vFade = clamp(1.0 - (-mv.z) / 22.0, 0.0, 1.0);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying float vAlong;
        varying float vRow;
        varying float vFade;
        vec3 hue(float h) {
          return clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
        }
        void main() {
          // Beating cilia scatter light into bands that ripple down each row.
          float wave = fract(vAlong * 3.0 - uTime * 1.4 + vRow * 0.13);
          float band = smoothstep(0.0, 0.25, wave) * (1.0 - smoothstep(0.35, 0.7, wave));
          vec3 c = hue(fract(vAlong * 1.5 - uTime * 0.35 + vRow * 0.07));
          gl_FragColor = vec4(c, (0.18 + band * 0.75) * vFade);
        }`,
    });
    return { bodyGeo, bodyMat, rows, rowMat };
  }, []);

  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    const rows = refs.current[0]?.children[1] as Mesh | undefined;
    if (rows) (rows.material as ShaderMaterial).uniforms.uTime.value = t;
    list.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      g.position.set(c.p[0] + Math.sin(t * 0.08 + i) * 0.6, c.p[1] + Math.sin(t * 0.12 + i * 2) * 0.5, c.p[2] + Math.cos(t * 0.07 + i) * 0.5);
      g.rotation.set(0.25 + Math.sin(t * 0.2 + i) * 0.2, t * 0.12 + i, Math.cos(t * 0.15 + i) * 0.15);
    });
  });

  return (
    <>
      {list.map((c, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={c.p} scale={[0.11 * c.s, 0.17 * c.s, 0.11 * c.s]}>
          <mesh geometry={parts.bodyGeo} material={parts.bodyMat} />
          <mesh geometry={parts.rows} material={parts.rowMat} />
        </group>
      ))}
    </>
  );
}
