'use client';

// Motion helpers shared by every creature: depth-band culling and an instanced school driver.

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Material,
  Matrix4,
  Object3D,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three';
import { dive, isReducedMotion } from '../../journey/store';
import { seeded } from '../noise';

/** Creatures only render and animate while the camera is within this many metres of their band. */
const BAND_MARGIN = 16;

export function inBand(cameraY: number, top: number, bottom: number) {
  return cameraY < top + BAND_MARGIN && cameraY > bottom - BAND_MARGIN;
}

/** Animation time, frozen when reduced motion is on. */
export function lifeTime(elapsed: number) {
  return isReducedMotion(dive.get()) ? 12 : elapsed;
}

/** Group that hides itself (and lets children skip work) outside a depth band. */
export function Band({ top, bottom, children }: { top: number; bottom: number; children: React.ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.visible = inBand(camera.position.y, top, bottom);
  }, -1);
  return <group ref={ref}>{children}</group>;
}

/** True when the object and all its ancestors are visible. */
export function shown(o: Object3D | null) {
  let p: Object3D | null = o;
  while (p) {
    if (!p.visible) return false;
    p = p.parent;
  }
  return !!o;
}

export interface Traits {
  /** Uniform random values 0..1, stable per instance. */
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
}

export type Path = (i: number, t: number, o: Traits, out: Vector3) => void;

export interface SchoolProps {
  geometry: BufferGeometry;
  material: Material | Material[];
  count: number;
  seed: number;
  path: Path;
  /** Min and max uniform scale. */
  scale?: [number, number];
  /** Roll into turns. */
  bank?: number;
  /** Look-ahead time used to orient each animal along its path. */
  lead?: number;
  /** Rotation applied after facing the direction of travel (e.g. pitch for hovering). */
  post?: (i: number, t: number, o: Traits, obj: Object3D) => void;
  /** Bioluminescent halo drawn at each animal. */
  glow?: Glow;
}

export interface Glow {
  color: string;
  /** Halo diameter in metres. */
  size: number;
  /** 0 = steady, 1 = strong independent twinkling. */
  twinkle?: number;
  /** Peak opacity. */
  strength?: number;
}

/** Additive point sprites whose positions are written by the owner every frame. */
export function glowCloud(count: number, glow: Glow, seed: number) {
  const rnd = seeded(seed + 1000);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  const seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) seeds[i] = rnd();
  g.setAttribute('aSeed', new BufferAttribute(seeds, 1));
  // Per-point brightness the owner may animate (1 = full).
  g.setAttribute('aLevel', new BufferAttribute(new Float32Array(count).fill(1), 1));
  const m = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uH: { value: 900 },
      uSize: { value: glow.size },
      uTwinkle: { value: glow.twinkle ?? 0 },
      uStrength: { value: glow.strength ?? 0.8 },
      uColor: { value: new Color(glow.color) },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uH;
      uniform float uSize;
      uniform float uTwinkle;
      attribute float aSeed;
      attribute float aLevel;
      varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(-mv.z, 0.3);
        gl_PointSize = uSize * uH * 1.2 / dist;
        float tw = 0.5 + 0.5 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 40.0);
        vA = aLevel * mix(1.0, pow(tw, 3.0), uTwinkle) * clamp(1.4 - dist / 22.0, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      varying float vA;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        if (r > 1.0) discard;
        float core = exp(-r * r * 9.0);
        float halo = exp(-r * r * 2.5) * 0.35;
        // Additive blending multiplies by alpha, so the falloff lives in alpha only.
        gl_FragColor = vec4(uColor, min(1.0, (core + halo) * vA * uStrength));
      }`,
  });
  return { geometry: g, material: m };
}

/** One instanced mesh of animals moving along per-instance paths. */
export function School({ geometry, material, count, seed, path, scale = [1, 1], bank = 0, lead = 0.12, post, glow }: SchoolProps) {
  const ref = useRef<InstancedMesh>(null);
  const glowRef = useRef<Points>(null);
  const cloud = useMemo(() => (glow ? glowCloud(count, glow, seed) : null), [glow, count, seed]);
  const traits = useMemo(() => {
    const rnd = seeded(seed);
    return Array.from({ length: count }, () => ({ a: rnd(), b: rnd(), c: rnd(), d: rnd(), e: rnd() }));
  }, [count, seed]);
  const work = useMemo(() => ({ dummy: new Object3D(), ahead: new Vector3(), prev: new Vector3(), m: new Matrix4() }), []);

  // Per-instance swim phase.
  useLayoutEffect(() => {
    const phases = new Float32Array(count);
    traits.forEach((o, i) => (phases[i] = o.e * Math.PI * 2));
    geometry.setAttribute('aPhase', new InstancedBufferAttribute(phases, 1));
  }, [geometry, count, traits]);

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh || !shown(mesh)) return;
    const t = lifeTime(state.clock.elapsedTime);
    const { dummy, ahead, prev } = work;
    for (let i = 0; i < count; i++) {
      const o = traits[i];
      path(i, t, o, dummy.position);
      path(i, t + lead, o, ahead);
      if (ahead.distanceToSquared(dummy.position) > 1e-10) dummy.lookAt(ahead);
      if (bank) {
        path(i, t - lead, o, prev);
        // Signed turn rate from the change of heading.
        const turn = (ahead.x - dummy.position.x) * (dummy.position.z - prev.z) - (ahead.z - dummy.position.z) * (dummy.position.x - prev.x);
        dummy.rotateZ(Math.max(-0.6, Math.min(0.6, turn * bank)));
      }
      post?.(i, t, o, dummy);
      dummy.scale.setScalar(scale[0] + (scale[1] - scale[0]) * o.d);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    const pts = glowRef.current;
    if (pts) {
      const attr = pts.geometry.attributes.position as BufferAttribute;
      for (let i = 0; i < count; i++) {
        // Instance translation lives in the last column of its matrix.
        mesh.getMatrixAt(i, work.m);
        attr.setXYZ(i, work.m.elements[12], work.m.elements[13], work.m.elements[14]);
      }
      attr.needsUpdate = true;
      const u = (pts.material as ShaderMaterial).uniforms;
      u.uTime.value = t;
      u.uH.value = state.size.height * state.gl.getPixelRatio();
    }
  });

  if (count <= 0) return null;
  return (
    <>
      <instancedMesh ref={ref} args={[geometry, material as Material, count]} frustumCulled={false} />
      {cloud && <points ref={glowRef} geometry={cloud.geometry} material={cloud.material} frustumCulled={false} />}
    </>
  );
}

/** Elliptical loop around a centre with per-animal radius, height and phase jitter. */
export function orbit(center: [number, number, number], rx: number, rz: number, speed: number, spread = 0.3, rise = 0.8): Path {
  return (i, t, o, out) => {
    const a = t * speed * (0.9 + o.b * 0.2) + o.a * Math.PI * 2 * 0.25 + i * 0.02;
    const r = 1 - spread / 2 + o.b * spread;
    out.set(
      center[0] + Math.cos(a) * rx * r,
      center[1] + (o.c - 0.5) * rise + Math.sin(t * 0.5 + o.e * 6) * 0.12,
      center[2] + Math.sin(a) * rz * r,
    );
  };
}

/** Slow wandering drift inside a box, for loose aggregations. */
export function drift(center: [number, number, number], size: [number, number, number], speed = 0.08): Path {
  return (_i, t, o, out) => {
    const s = speed * (0.6 + o.e * 0.8);
    out.set(
      center[0] + Math.sin(t * s + o.a * 40) * size[0] * (0.4 + o.b * 0.6),
      center[1] + Math.sin(t * s * 0.7 + o.c * 30) * size[1] * (0.4 + o.d * 0.6),
      center[2] + Math.cos(t * s * 0.9 + o.b * 50) * size[2] * (0.4 + o.c * 0.6),
    );
  };
}
