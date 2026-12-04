'use client';

// Secondary atmosphere: suspended particles (brighter inside the drone's spotlight),
// small fish silhouettes and the swaying guide cable with its lamps.

import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  ShaderMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { dive, isReducedMotion, rt } from '../journey/store';
import { BEACON, SKILL_STATION, SURFACE_STATION } from '../journey/world';
import { materials } from './materials';
import { seeded } from './noise';

export function MarineSnow({ count }: { count: number }) {
  const ref = useRef<Points>(null);
  const { geometry, material } = useMemo(() => {
    const rnd = seeded(99);
    const positions = new Float32Array(count * 3);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rnd() - 0.5) * 28;
      positions[i * 3 + 1] = (rnd() - 0.5) * 18;
      positions[i * 3 + 2] = (rnd() - 0.5) * 28;
      seeds[i] = rnd();
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(positions, 3));
    g.setAttribute('aSeed', new BufferAttribute(seeds, 1));
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCam: { value: new Vector3() },
        uLightPos: { value: new Vector3() },
        uLightDir: { value: new Vector3(0, 0, -1) },
        uLight: { value: 0 },
        uPixel: { value: 1 },
        uColor: { value: new Color('#cfeef6') },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uCam;
        uniform vec3 uLightPos;
        uniform vec3 uLightDir;
        uniform float uLight;
        uniform float uPixel;
        attribute float aSeed;
        varying float vAlpha;
        const vec3 BOX = vec3(28.0, 18.0, 28.0);
        void main() {
          vec3 p = position;
          p.y -= uTime * (0.04 + aSeed * 0.05);
          p.x += sin(uTime * 0.21 + aSeed * 21.0) * 0.35;
          p.z += cos(uTime * 0.17 + aSeed * 13.0) * 0.35;
          vec3 rel = mod(p - uCam + BOX * 0.5, BOX) - BOX * 0.5;
          vec3 world = uCam + rel;
          vec4 mv = viewMatrix * vec4(world, 1.0);
          gl_Position = projectionMatrix * mv;
          float dist = max(-mv.z, 0.4);
          gl_PointSize = uPixel * (1.2 + aSeed * 2.2) * (6.0 / dist);
          vec3 toP = world - uLightPos;
          float d = length(toP) + 1e-4;
          float cone = smoothstep(0.88, 0.98, dot(toP / d, uLightDir)) * uLight * clamp(1.0 - d / 20.0, 0.0, 1.0);
          float fade = clamp(1.0 - dist / 24.0, 0.0, 1.0);
          vAlpha = (0.14 + cone * 0.9) * fade;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          float r = length(gl_PointCoord - 0.5);
          if (r > 0.5) discard;
          gl_FragColor = vec4(uColor, vAlpha * (1.0 - r * 2.0));
        }`,
    });
    return { geometry: g, material: mat };
  }, [count]);

  useFrame((state) => {
    const p = ref.current;
    if (!p) return;
    const u = (p.material as ShaderMaterial).uniforms;
    const reduced = isReducedMotion(dive.get());
    if (!reduced) u.uTime.value = state.clock.elapsedTime;
    u.uCam.value.copy(state.camera.position);
    u.uLightPos.value.set(...rt.lightPos);
    u.uLightDir.value.set(...rt.lightDir);
    u.uLight.value = rt.lightOn;
    u.uPixel.value = state.gl.getPixelRatio() * (state.size.height / 900) * 3;
  });

  return <points ref={ref} geometry={geometry} material={material} frustumCulled={false} />;
}

const SCHOOLS = [
  { center: new Vector3(-9, -11, -9), rx: 7, rz: 4, speed: 0.12 },
  { center: new Vector3(10, -31, -11), rx: 6, rz: 3.5, speed: -0.1 },
  { center: new Vector3(-11, -47, -10), rx: 6, rz: 3, speed: 0.09 },
];
const PER_SCHOOL = 7;

export function Fish({ schools }: { schools: number }) {
  const ref = useRef<InstancedMesh>(null);
  const count = schools * PER_SCHOOL;
  const geometry = useMemo(() => {
    const body = new SphereGeometry(1, 10, 6);
    body.scale(0.07, 0.11, 0.26);
    const tail = new ConeGeometry(0.09, 0.14, 3);
    tail.rotateX(Math.PI / 2);
    tail.scale(0.25, 1, 1);
    tail.translate(0, 0, -0.32);
    const merged = mergeGeometries([body.toNonIndexed(), tail.toNonIndexed()]);
    return merged ?? body;
  }, []);
  const material = useMemo(() => new MeshStandardMaterial({ color: '#0d222b', roughness: 0.6, metalness: 0.3 }), []);
  const offsets = useMemo(() => {
    const rnd = seeded(7);
    return Array.from({ length: SCHOOLS.length * PER_SCHOOL }, () => ({
      a: rnd() * 0.9,
      y: (rnd() - 0.5) * 1.4,
      r: 0.8 + rnd() * 0.5,
      s: 0.7 + rnd() * 0.6,
    }));
  }, []);
  const dummy = useMemo(() => new Object3D(), []);
  const ahead = useMemo(() => new Vector3(), []);

  useFrame((state) => {
    const mesh = ref.current;
    if (!mesh) return;
    const reduced = isReducedMotion(dive.get());
    const t = reduced ? 0 : state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      const school = SCHOOLS[Math.floor(i / PER_SCHOOL)];
      const o = offsets[i];
      const a = t * school.speed + o.a;
      const place = (angle: number, out: Vector3) =>
        out.set(
          school.center.x + Math.cos(angle) * school.rx * o.r,
          school.center.y + o.y + Math.sin(t * 0.4 + i) * 0.2,
          school.center.z + Math.sin(angle) * school.rz * o.r,
        );
      place(a, dummy.position);
      place(a + 0.05 * Math.sign(school.speed), ahead);
      dummy.lookAt(ahead);
      dummy.rotateY(reduced ? 0 : Math.sin(t * 6 + i) * 0.12);
      dummy.scale.setScalar(o.s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;
  return <instancedMesh ref={ref} args={[geometry, material, count]} frustumCulled={false} />;
}

// The guide cable runs from the surface station down past every area to the beacon.
const CABLE_POINTS = [
  [SURFACE_STATION.cage[0], SURFACE_STATION.cage[1] - 0.6, SURFACE_STATION.cage[2]],
  [3.4, -12, -7.5],
  [-3.6, -24.9, -5.4],
  [1.2, -25.8, -5.8],
  [2.6, -33, -9],
  [5.2, -41.2, -7.6],
  [9.8, -41.6, -4.2],
  [3, -48, -10],
  [SKILL_STATION.position[0] + 2.4, SKILL_STATION.position[1] + 0.05, SKILL_STATION.position[2] + 3.2],
  [-2, -64, -10],
  [BEACON.position[0] - 0.8, BEACON.position[1] + 0.1, BEACON.position[2] + 0.6],
].map(([x, y, z]) => new Vector3(x, y, z));

export function GuideCable() {
  const cable = useRef<Mesh>(null);
  const lamps = useRef<InstancedMesh>(null);
  const curve = useMemo(() => new CatmullRomCurve3(CABLE_POINTS, false, 'centripetal', 0.4), []);
  const geometry = useMemo(() => new TubeGeometry(curve, 420, 0.035, 6, false), [curve]);
  const material = useMemo(() => {
    const mat = materials().cable.clone();
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      mat.userData.shader = shader;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\ntransformed.x += sin(uTime * 0.55 + position.y * 0.16) * 0.12;\ntransformed.z += cos(uTime * 0.4 + position.y * 0.11) * 0.08;',
        );
    };
    return mat;
  }, []);
  const lampData = useMemo(() => {
    const n = 26;
    const pts: Vector3[] = [];
    for (let i = 1; i < n; i++) pts.push(curve.getPointAt(i / n));
    return pts;
  }, [curve]);
  const lampGeometry = useMemo(() => new SphereGeometry(0.06, 8, 6), []);
  const lampMaterial = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);

  const lampDummy = useMemo(() => new Object3D(), []);

  useFrame((state) => {
    const reduced = isReducedMotion(dive.get());
    const t = state.clock.elapsedTime;
    const mesh = lamps.current;
    if (mesh) {
      if (!mesh.userData.colored) {
        const amber = new Color('#E5AD59');
        const teal = new Color('#4fd6c8');
        lampData.forEach((_, i) => mesh.setColorAt(i, i % 3 === 0 ? amber : teal));
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.userData.colored = true;
      }
      if (!reduced || !mesh.userData.placed) {
        const tt = reduced ? 0 : t;
        lampData.forEach((p, i) => {
          lampDummy.position.set(
            p.x + Math.sin(tt * 0.55 + p.y * 0.16) * 0.12,
            p.y + 0.06,
            p.z + Math.cos(tt * 0.4 + p.y * 0.11) * 0.08,
          );
          lampDummy.updateMatrix();
          mesh.setMatrixAt(i, lampDummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.userData.placed = true;
      }
    }
    const c = cable.current;
    const shader = c ? (c.material as MeshStandardMaterial).userData.shader : null;
    if (shader) shader.uniforms.uTime.value = reduced ? 0 : t;
  });

  return (
    <>
      <mesh ref={cable} geometry={geometry} material={material} />
      <instancedMesh ref={lamps} args={[lampGeometry, lampMaterial, lampData.length]} />
    </>
  );
}
