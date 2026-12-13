'use client';

// Abyssopelagic (abyssal) zone, 4,000–6,000 m: near-freezing, crushing pressure and life
// that runs on chemosynthesis. A hydrothermal vent field with black-smoker chimneys, giant
// tube worms, yeti crabs and amphipods, plus sea pigs and a tripod fish on the rock shelf.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Object3D,
  Points,
  Quaternion,
  ShaderMaterial,
  Sprite,
  Vector3,
} from 'three';
import { Rock, rockGeometry } from '../Ocean';
import { seeded } from '../noise';
import { glowMaterial, limb, merge, paint, skin, swim, v3 } from './anatomy';
import { drift, lifeTime, School, shown } from './motion';
import { amphipod, crab, seaPig, tripodFish } from './species';
import { count, type Quality } from './Sunlight';

const SWAY_AXIS = new Vector3(1, 0, 0.4).normalize();
const SHELF: [number, number, number] = [-13, -58.9, -7.5];
const CHIMNEYS: { top: [number, number, number]; r: number; h: number; seed: number }[] = [
  { top: [-13.7, -56.2, -8.1], r: 0.5, h: 2.8, seed: 71 },
  { top: [-12.1, -56.9, -6.9], r: 0.38, h: 2.1, seed: 72 },
  { top: [-14.5, -57.5, -6.5], r: 0.3, h: 1.5, seed: 73 },
];

export function AbyssalLife({ q }: { q: Quality }) {
  return (
    // Shifted to sit behind and right of the skill station, clear of the skills panel.
    <group position={[10.2, -0.3, -5.8]}>
      <Rock position={SHELF} radius={3.2} height={3.2} seed={70} taper={0.92} dark />
      <Chimneys />
      <Smoke perChimney={q.level === 2 ? 140 : q.level === 1 ? 90 : 50} />
      <TubeWorms n={count(q, 46)} />
      <YetiCrabs />
      <Amphipods q={q} />
      <SeaPigs />
      <TripodFish />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Vent chimneys and black smoke
// ---------------------------------------------------------------------------

function Chimneys() {
  const geometry = useMemo(() => {
    const crust = new Color('#2a221e');
    const oxide = new Color('#7d4a22');
    const mat = new Color('#cfc6b0');
    const parts = CHIMNEYS.map((c) => {
      const g = rockGeometry(c.r, c.h, c.seed, 0.34);
      paint(g, (p) => {
        const f = 1 + p.y / c.h; // 0 at base, 1 at top
        const col = crust.clone().lerp(oxide, Math.max(0, f - 0.55) * 1.6 * (0.5 + 0.5 * Math.sin(p.x * 40 + p.z * 30)));
        // Pale bacterial mats near the base.
        return col.lerp(mat, Math.max(0, 0.22 - f) * 3.2);
      });
      g.translate(...c.top);
      return g;
    });
    return merge(parts);
  }, []);
  const material = useMemo(() => {
    const m = skin({ roughness: 0.95, metalness: 0.05 });
    m.flatShading = true;
    return m;
  }, []);
  const glow = useMemo(() => glowMaterial('#ff7a36', 0.3), []);
  const glows = useRef<(Sprite | null)[]>([]);
  useFrame((state) => {
    if (!shown(glows.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    glows.current.forEach((s, i) => s?.scale.setScalar(0.5 + Math.sin(t * 3 + i * 2) * 0.06));
  });
  return (
    <>
      <mesh geometry={geometry} material={material} />
      {CHIMNEYS.map((c, i) => (
        <sprite key={i} ref={(el) => void (glows.current[i] = el)} material={glow} position={[c.top[0], c.top[1] + 0.08, c.top[2]]} />
      ))}
    </>
  );
}

function Smoke({ perChimney }: { perChimney: number }) {
  const ref = useRef<Points>(null);
  const { geometry, material } = useMemo(() => {
    const n = perChimney * CHIMNEYS.length;
    const rnd = seeded(77);
    const origin = new Float32Array(n * 3);
    const seeds = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const c = CHIMNEYS[i % CHIMNEYS.length];
      origin.set([c.top[0], c.top[1] + 0.05, c.top[2]], i * 3);
      seeds[i * 2] = rnd();
      seeds[i * 2 + 1] = c.r;
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(origin, 3));
    g.setAttribute('aSeed', new BufferAttribute(seeds, 2));
    const m = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 }, uH: { value: 900 } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uH;
        attribute vec2 aSeed;
        varying float vAlpha;
        varying float vLife;
        void main() {
          float s = aSeed.x;
          float life = fract(uTime * (0.09 + s * 0.05) + s * 7.31);
          vec3 p = position;
          float rise = life * (3.6 + s * 1.4);
          float spread = aSeed.y * 0.35 + life * life * 1.3;
          float a = s * 43.0 + life * 3.0;
          p += vec3(cos(a) * spread, rise, sin(a) * spread);
          p.x += life * life * 1.1; // carried by the bottom current
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(-mv.z, 0.5);
          gl_PointSize = (0.14 + life * 0.85) * uH * 1.2 / dist;
          vAlpha = smoothstep(0.0, 0.08, life) * (1.0 - life) * clamp(1.0 - dist / 28.0, 0.0, 1.0);
          vLife = life;
        }`,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vLife;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          // Hot, mineral-laden plume: dark grey, faintly warm at the orifice.
          vec3 c = mix(vec3(0.36, 0.26, 0.18), vec3(0.21, 0.21, 0.22), smoothstep(0.0, 0.25, vLife));
          gl_FragColor = vec4(c, vAlpha * 0.7 * (1.0 - r * 2.0));
        }`,
    });
    return { geometry: g, material: m };
  }, [perChimney]);

  useFrame((state) => {
    const p = ref.current;
    if (!p || !shown(p)) return;
    const u = (p.material as ShaderMaterial).uniforms;
    u.uTime.value = lifeTime(state.clock.elapsedTime);
    u.uH.value = state.size.height * state.gl.getPixelRatio();
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

// ---------------------------------------------------------------------------
// Giant tube worms (Riftia pachyptila)
// ---------------------------------------------------------------------------

function TubeWorms({ n }: { n: number }) {
  const tubes = useRef<InstancedMesh>(null);
  const plumes = useRef<InstancedMesh>(null);
  const data = useMemo(() => {
    const rnd = seeded(79);
    return Array.from({ length: n }, (_, i) => {
      const c = CHIMNEYS[i % 2];
      const a = rnd() * Math.PI * 2;
      const r = 0.45 + Math.pow(rnd(), 0.7) * 1.1;
      const base = new Vector3(c.top[0] + Math.cos(a) * r, SHELF[1] - 0.05, c.top[2] + Math.sin(a) * r);
      const lean = new Quaternion().setFromAxisAngle(new Vector3(Math.sin(a), 0, -Math.cos(a)), -(0.08 + rnd() * 0.25));
      return { base, lean, h: 0.45 + rnd() * 0.85, phase: rnd() * 6.28, size: 0.8 + rnd() * 0.5 };
    });
  }, [n]);
  const { tubeGeo, plumeGeo, tubeMat, plumeMat } = useMemo(() => {
    const tubeGeo = new CylinderGeometry(0.028, 0.04, 1, 7, 3, true);
    tubeGeo.translate(0, 0.5, 0);
    const white = new Color('#ece5d3');
    const base = new Color('#7a6e5c');
    paint(tubeGeo, (p) => base.clone().lerp(white, Math.min(1, p.y * 2.2)));
    const filaments = [];
    for (let k = 0; k < 26; k++) {
      const a = k * 2.39996;
      const r = 0.01 + (k / 26) * 0.03;
      filaments.push(limb([v3(Math.cos(a) * r * 0.5, 0, Math.sin(a) * r * 0.5), v3(Math.cos(a) * r * 1.6, 0.09, Math.sin(a) * r * 1.6), v3(Math.cos(a) * r * 2.2, 0.16, Math.sin(a) * r * 2.2)], 0.008, 0.003, 4));
    }
    const plumeGeo = paint(merge(filaments), '#c8182c');
    return {
      tubeGeo,
      plumeGeo,
      tubeMat: skin({ roughness: 0.75 }),
      plumeMat: skin({ roughness: 0.5, emissive: '#3a0308', emissiveIntensity: 1 }),
    };
  }, []);
  const work = useMemo(() => ({ o: new Object3D(), q: new Quaternion(), top: new Vector3() }), []);
  const placed = useRef(false);

  useFrame((state) => {
    const tm = tubes.current;
    const pm = plumes.current;
    if (!tm || !pm || !shown(tm)) return;
    const t = lifeTime(state.clock.elapsedTime);
    const { o, top, q } = work;
    data.forEach((d, i) => {
      if (!placed.current) {
        o.position.copy(d.base);
        o.quaternion.copy(d.lean);
        o.scale.set(1, d.h, 1);
        o.updateMatrix();
        tm.setMatrixAt(i, o.matrix);
      }
      top.set(0, d.h, 0).applyQuaternion(d.lean).add(d.base);
      o.position.copy(top);
      q.setFromAxisAngle(SWAY_AXIS, Math.sin(t * 0.8 + d.phase) * 0.18);
      o.quaternion.copy(d.lean).multiply(q);
      o.scale.setScalar(d.size * (0.92 + 0.08 * Math.sin(t * 0.5 + d.phase)));
      o.updateMatrix();
      pm.setMatrixAt(i, o.matrix);
    });
    if (!placed.current) tm.instanceMatrix.needsUpdate = true;
    placed.current = true;
    pm.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={tubes} args={[tubeGeo, tubeMat, n]} frustumCulled={false} />
      <instancedMesh ref={plumes} args={[plumeGeo, plumeMat, n]} frustumCulled={false} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Vent fauna and shelf dwellers
// ---------------------------------------------------------------------------

const YETI: { p: [number, number, number]; yaw: number }[] = [
  { p: [-13.1, -58.85, -7.3], yaw: 0.4 },
  { p: [-14.1, -58.85, -7.4], yaw: 2.2 },
  { p: [-12.7, -58.85, -8.4], yaw: -0.9 },
  { p: [-11.6, -58.85, -7.4], yaw: 1.6 },
  { p: [-14.9, -58.85, -7.0], yaw: -2.4 },
  { p: [-13.4, -58.85, -6.4], yaw: 3.0 },
];

function YetiCrabs() {
  const geometry = useMemo(() => crab('#e6dfd0', true), []);
  const material = useMemo(() => skin({ roughness: 0.8 }), []);
  const refs = useRef<(Group | null)[]>([]);
  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    YETI.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      // Yeti crabs wave their hairy claws to farm bacteria.
      g.rotation.set(Math.sin(t * 1.4 + i) * 0.05, c.yaw + Math.sin(t * 0.3 + i) * 0.3, Math.sin(t * 1.1 + i * 2) * 0.06);
    });
  });
  return (
    <>
      {YETI.map((c, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={c.p} scale={0.3}>
          <mesh geometry={geometry} material={material} />
        </group>
      ))}
    </>
  );
}

function Amphipods({ q }: { q: Quality }) {
  const n = count(q, 70);
  const geometry = useMemo(() => amphipod('#e9d6c0'), []);
  const material = useMemo(() => swim(skin({ roughness: 0.6, opacity: 0.9 }), { length: 0.08, amp: 0.003, freq: 60, speed: 25, instanced: true }), []);
  const path = useMemo(() => drift([-13.2, -57.4, -7.4], [1.9, 1.3, 1.5], 0.35), []);
  return <School geometry={geometry} material={material} count={n} seed={81} path={path} scale={[1, 1.6]} lead={0.15} />;
}

const PIGS: { p: [number, number, number]; yaw: number }[] = [
  { p: [-11.2, -58.86, -6.0], yaw: 0.9 },
  { p: [-15.1, -58.9, -8.6], yaw: -2.2 },
  { p: [-12.2, -58.9, -9.7], yaw: 2.8 },
];

function SeaPigs() {
  const geometry = useMemo(() => seaPig(), []);
  const material = useMemo(() => skin({ roughness: 0.45, opacity: 0.9, emissive: '#2a1416', emissiveIntensity: 1 }), []);
  const refs = useRef<(Group | null)[]>([]);
  useFrame((state) => {
    if (!shown(refs.current[0] ?? null)) return;
    const t = lifeTime(state.clock.elapsedTime);
    PIGS.forEach((c, i) => {
      const g = refs.current[i];
      if (!g) return;
      const walk = Math.sin(t * 0.06 + i * 2) * 0.4;
      g.position.set(c.p[0] + Math.sin(c.yaw) * walk, c.p[1] + Math.abs(Math.sin(t * 1.6 + i)) * 0.006, c.p[2] + Math.cos(c.yaw) * walk);
      g.rotation.set(Math.sin(t * 1.6 + i) * 0.02, c.yaw, 0);
    });
  });
  return (
    <>
      {PIGS.map((c, i) => (
        <group key={i} ref={(el) => void (refs.current[i] = el)} position={c.p} rotation={[0, c.yaw, 0]}>
          <mesh geometry={geometry} material={material} />
        </group>
      ))}
    </>
  );
}

function TripodFish() {
  const geometry = useMemo(() => tripodFish(), []);
  const material = useMemo(() => skin({ roughness: 0.6 }), []);
  const ref = useRef<Group>(null);
  useFrame((state) => {
    const g = ref.current;
    if (!g || !shown(g)) return;
    const t = lifeTime(state.clock.elapsedTime);
    // Stands facing into the current, waiting for prey to drift onto its fin rays.
    g.rotation.set(Math.sin(t * 0.5) * 0.02, Math.PI / 2 + Math.sin(t * 0.13) * 0.08, Math.sin(t * 0.7) * 0.015);
  });
  return (
    <group ref={ref} position={[-11.1, -58.92, -8.5]}>
      <mesh geometry={geometry} material={material} />
    </group>
  );
}
