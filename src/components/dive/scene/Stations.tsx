'use client';

// Route stations: the surface station (about), log devices (volunteer experience), the equipment
// station (skills) and the communication beacon (contact).

import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointLight,
  TubeGeometry,
  Vector3,
} from 'three';
import type { ExperienceEntry, SkillGroup } from '@/content/types';
import { dive, isReducedMotion, targetKey, type Target } from '../journey/store';
import { BEACON, LOG_STATIONS, SKILL_STATION, SURFACE_STATION, skillModulePosition, stopCamera } from '../journey/world';
import { SceneLabel, useSelectable } from './interactive';
import { materials, screenTexture } from './materials';
import { Rod } from './parts';

const WHITE = new Color('#ffffff');

function isFocused(t: Target) {
  const d = dive.get();
  return d.mode !== 'exploring' && targetKey(d.target) === targetKey(t);
}

// ---------------------------------------------------------------------------

export function SurfaceStation() {
  const m = materials();
  const target = useMemo<Target>(() => ({ kind: 'about' }), []);
  const handlers = useSelectable(target);
  const buoy = useRef<Group>(null);
  const lamp = useRef<Mesh>(null);
  const [bx, by, bz] = SURFACE_STATION.position;
  const [cx, cy, cz] = SURFACE_STATION.cage;

  useFrame((state) => {
    const d = dive.get();
    const t = state.clock.elapsedTime;
    if (buoy.current && !isReducedMotion(d)) {
      buoy.current.position.y = by + Math.sin(t * 0.8) * 0.08;
      buoy.current.rotation.z = Math.sin(t * 0.6) * 0.04;
    }
    if (lamp.current) lamp.current.scale.setScalar(d.highlight === 'about' || isFocused(target) ? 1.6 : 1);
  });

  const cage: [number, number, number][] = [
    [-0.6, 0, -0.6],
    [0.6, 0, -0.6],
    [0.6, 0, 0.6],
    [-0.6, 0, 0.6],
  ];

  return (
    <>
      <group ref={buoy} position={[bx, by, bz]}>
        <mesh material={m.foam}>
          <cylinderGeometry args={[1.2, 1.0, 0.6, 24]} />
        </mesh>
        <mesh material={m.rubber} position={[0, -0.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.02, 0.07, 8, 28]} />
        </mesh>
        <mesh material={m.darkMetal} position={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.25, 0.35, 0.4, 14]} />
        </mesh>
      </group>
      <Rod from={[bx, by - 0.6, bz]} to={[cx, cy + 0.75, cz]} radius={0.03} material={m.cable} />
      <group position={[cx, cy, cz]}>
        <mesh {...handlers} visible={false}>
          <boxGeometry args={[2, 2.4, 2]} />
        </mesh>
        {cage.map((c, i) => (
          <Rod key={i} from={[c[0], -0.7, c[2]]} to={[c[0], 0.75, c[2]]} radius={0.025} />
        ))}
        {cage.map((c, i) => {
          const n = cage[(i + 1) % 4];
          return (
            <group key={`r${i}`}>
              <Rod from={[c[0], 0.75, c[2]]} to={[n[0], 0.75, n[2]]} radius={0.025} />
              <Rod from={[c[0], -0.7, c[2]]} to={[n[0], -0.7, n[2]]} radius={0.025} />
            </group>
          );
        })}
        <mesh material={m.brushed} position={[0, 0, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 1.0, 18]} />
        </mesh>
        <mesh material={m.rubber} position={[0, 0.52, 0]}>
          <cylinderGeometry args={[0.31, 0.31, 0.08, 18]} />
        </mesh>
        <mesh material={m.rubber} position={[0, -0.52, 0]}>
          <cylinderGeometry args={[0.31, 0.31, 0.08, 18]} />
        </mesh>
        <mesh ref={lamp} material={m.amberLight} position={[0.32, 0.25, 0.2]}>
          <sphereGeometry args={[0.05, 10, 8]} />
        </mesh>
        <SceneLabel position={[0, 1.35, 0]} zone={0} objectKey="about" code="ST-00" title="Surface Station · About" />
      </group>
    </>
  );
}

// ---------------------------------------------------------------------------

export function LogStation({ entry, index }: { entry: ExperienceEntry; index: number }) {
  const m = materials();
  const target = useMemo<Target>(() => ({ kind: 'log', index }), [index]);
  const key = targetKey(target)!;
  const handlers = useSelectable(target);
  const { position, yaw } = LOG_STATIONS[index];
  const screen = useRef<Mesh>(null);
  const blink = useRef<Mesh>(null);
  const glow = useRef(0.6);
  const screenMaterial = useMemo(
    () => new MeshBasicMaterial({ map: screenTexture('log', entry.code), toneMapped: false, color: '#8fb3bb' }),
    [entry.code],
  );
  const facing = useMemo(() => {
    const cam = stopCamera(2);
    return Math.atan2(cam.x - position[0], cam.z - position[2]) + yaw * 0.3;
  }, [position, yaw]);

  useFrame((state, delta) => {
    const d = dive.get();
    const hot = d.highlight === key || isFocused(target);
    glow.current += ((hot ? 1.5 : 0.6) - glow.current) * Math.min(1, delta * 5);
    if (screen.current) (screen.current.material as MeshBasicMaterial).color.setScalar(glow.current);
    if (blink.current) blink.current.visible = isReducedMotion(d) || Math.sin(state.clock.elapsedTime * 2 + index * 1.7) > 0.3;
  });

  const feet = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return [Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55] as [number, number, number];
  });

  return (
    <group position={position} rotation={[0, facing, 0]}>
      <mesh {...handlers} position={[0, 1.2, 0]} visible={false}>
        <cylinderGeometry args={[0.8, 0.8, 2.6, 10]} />
      </mesh>
      {feet.map((f, i) => (
        <Rod key={i} from={[f[0] * 0.3, 0.85, f[2] * 0.3]} to={f} radius={0.03} material={m.weathered} />
      ))}
      <mesh material={m.brushed} position={[0, 1.25, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.86, 20]} />
      </mesh>
      <mesh material={m.rubber} position={[0, 0.83, 0]}>
        <cylinderGeometry args={[0.265, 0.265, 0.07, 20]} />
      </mesh>
      <mesh material={m.rubber} position={[0, 1.68, 0]}>
        <cylinderGeometry args={[0.265, 0.265, 0.07, 20]} />
      </mesh>
      <group position={[0, 1.28, 0.27]} rotation={[-0.15, 0, 0]}>
        <RoundedBox args={[0.46, 0.32, 0.05]} radius={0.015} smoothness={2} material={m.darkMetal} />
        <mesh ref={screen} material={screenMaterial} position={[0, 0, 0.026]}>
          <planeGeometry args={[0.4, 0.25]} />
        </mesh>
      </group>
      <Rod from={[0.12, 1.7, -0.05]} to={[0.12, 2.25, -0.05]} radius={0.01} />
      <mesh ref={blink} material={m.amberLight} position={[0.12, 2.27, -0.05]}>
        <sphereGeometry args={[0.03, 8, 6]} />
      </mesh>
      <Rod from={[-0.1, 0.85, -0.2]} to={[-0.5, 0.02, -0.9]} radius={0.02} material={m.cable} />
      <SceneLabel position={[0, 2.65, 0]} zone={2} objectKey={key} code={entry.code} title={`${entry.role}`}>
        <span className="scene-label__sub">
          {entry.organisation} · {entry.dates}
        </span>
      </SceneLabel>
    </group>
  );
}

// ---------------------------------------------------------------------------

function SkillModule({ group, index, count }: { group: SkillGroup; index: number; count: number }) {
  const m = materials();
  const target = useMemo<Target>(() => ({ kind: 'skills', groupId: group.id }), [group.id]);
  const key = targetKey(target)!;
  const handlers = useSelectable(target);
  const hub = useMemo(() => new Vector3(...SKILL_STATION.position), []);
  const pos = useMemo(() => skillModulePosition(index, count), [index, count]);
  const local = useMemo(() => pos.clone().sub(hub), [pos, hub]);
  const strip = useRef<Mesh>(null);
  const cable = useRef<Mesh>(null);
  const level = useRef(0);
  const stripMaterial = useMemo(() => new MeshBasicMaterial({ color: '#4fd6c8', toneMapped: false }), []);
  const cableMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#1b2024', emissive: '#4fd6c8', emissiveIntensity: 0, roughness: 0.8 }),
    [],
  );
  const cableGeometry = useMemo(() => {
    const a = new Vector3(0, 0.2, 0);
    const b = local.clone().setY(local.y + 0.1);
    const mid = a.clone().lerp(b, 0.5).setY(-0.05);
    return new TubeGeometry(new CatmullRomCurve3([a, mid, b]), 24, 0.03, 6, false);
  }, [local]);
  const facing = Math.atan2(-local.x, -local.z) + Math.PI;

  useFrame((state, delta) => {
    const d = dive.get();
    const focusedGroup = d.mode !== 'exploring' && d.target?.kind === 'skills' && (d.target.groupId === group.id || d.target.groupId === null);
    const sweep = isReducedMotion(d) ? 0 : Math.max(0, Math.sin(state.clock.elapsedTime * 0.8 - index * 0.9)) * 0.35;
    const goal = d.highlight === key || focusedGroup ? 1 : 0.18 + sweep;
    level.current += (goal - level.current) * Math.min(1, delta * 4);
    stripMaterial.color.set('#1C6570').lerp(WHITE, level.current * 0.85);
    if (cable.current) (cable.current.material as MeshStandardMaterial).emissiveIntensity = level.current * 1.4;
    if (strip.current) strip.current.scale.x = 0.4 + level.current * 0.6;
  });

  return (
    <>
      <mesh ref={cable} geometry={cableGeometry} material={cableMaterial} />
      <group position={local} rotation={[0, facing, 0]}>
        <mesh {...handlers} visible={false} position={[0, 0.25, 0]}>
          <boxGeometry args={[1.1, 1.0, 1.0]} />
        </mesh>
        <RoundedBox args={[0.56, 0.36, 0.42]} radius={0.04} smoothness={2} material={m.darkMetal} position={[0, 0.3, 0]} />
        <Rod from={[-0.2, 0.12, 0]} to={[-0.24, -0.1, 0]} radius={0.025} material={m.weathered} />
        <Rod from={[0.2, 0.12, 0]} to={[0.24, -0.1, 0]} radius={0.025} material={m.weathered} />
        <mesh ref={strip} material={stripMaterial} position={[0, 0.34, 0.215]}>
          <boxGeometry args={[0.42, 0.05, 0.01]} />
        </mesh>
        <mesh material={m.brushed} position={[0, 0.5, -0.05]}>
          <cylinderGeometry args={[0.06, 0.06, 0.06, 10]} />
        </mesh>
        <SceneLabel position={[0, 0.95, 0]} zone={3} objectKey={key} code={`EX-${String(index + 1).padStart(2, '0')}`} title={group.label} />
      </group>
    </>
  );
}

export function SkillStation({ groups }: { groups: SkillGroup[] }) {
  const m = materials();
  const target = useMemo<Target>(() => ({ kind: 'skills', groupId: null }), []);
  const handlers = useSelectable(target);
  const core = useRef<Mesh>(null);
  useFrame((state) => {
    if (core.current && !isReducedMotion(dive.get())) core.current.rotation.y = state.clock.elapsedTime * 0.4;
  });
  return (
    <group position={SKILL_STATION.position}>
      <mesh {...handlers} visible={false} position={[0, 0.8, 0]}>
        <cylinderGeometry args={[0.9, 0.9, 1.9, 10]} />
      </mesh>
      <mesh material={m.darkMetal} position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.75, 0.85, 0.3, 24]} />
      </mesh>
      <mesh material={m.brushed} position={[0, 0.85, 0]}>
        <cylinderGeometry args={[0.42, 0.46, 1.1, 24]} />
      </mesh>
      <mesh material={m.rubber} position={[0, 1.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.43, 0.035, 8, 24]} />
      </mesh>
      <mesh material={m.glass} position={[0, 1.42, 0]}>
        <sphereGeometry args={[0.42, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      <mesh ref={core} material={m.tealLight} position={[0, 1.6, 0]}>
        <octahedronGeometry args={[0.13, 0]} />
      </mesh>
      {groups.map((g, i) => (
        <SkillModule key={g.id} group={g} index={i} count={groups.length} />
      ))}
      <SceneLabel position={[0, 2.3, 0]} zone={3} objectKey="skills:all" code="EX-04" title="Equipment station · Skills" />
    </group>
  );
}

// ---------------------------------------------------------------------------

export function Beacon() {
  const m = materials();
  const target = useMemo<Target>(() => ({ kind: 'contact' }), []);
  const handlers = useSelectable(target);
  const head = useRef<Mesh>(null);
  const reflector = useRef<Group>(null);
  const light = useRef<PointLight>(null);
  const waves = useRef<(Mesh | null)[]>([]);
  const level = useRef(0);
  const h = BEACON.height;
  const coreMaterial = useMemo(() => new MeshBasicMaterial({ color: '#E5AD59', toneMapped: false }), []);
  const waveMaterials = useMemo(
    () =>
      [0, 1, 2].map(
        () => new MeshBasicMaterial({ color: '#9fe8f2', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
      ),
    [],
  );

  useFrame((state, delta) => {
    const d = dive.get();
    const reduced = isReducedMotion(d);
    const t = state.clock.elapsedTime;
    const hot = d.beaconActive ? 1 : d.highlight === 'contact' ? 0.5 : 0;
    level.current += (hot - level.current) * Math.min(1, delta * 2.5);
    const L = level.current;
    coreMaterial.color.set('#E5AD59').lerp(WHITE, L * 0.8);
    if (head.current) head.current.scale.setScalar(1 + L * 0.35);
    if (reflector.current && !reduced) reflector.current.rotation.y = t * (0.4 + L * 1.6);
    if (light.current) light.current.intensity = 2 + L * 26;
    waves.current.forEach((w, i) => {
      if (!w) return;
      const f = reduced ? 0.5 : (t * 0.35 + i / 3) % 1;
      w.scale.setScalar(0.5 + f * 6);
      waveMaterials[i].opacity = d.beaconActive ? (1 - f) * 0.35 : 0;
    });
  });

  const guy = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    return [Math.sin(a) * 2.4, 0.05, Math.cos(a) * 2.4] as [number, number, number];
  });

  return (
    <group position={BEACON.position}>
      <mesh {...handlers} visible={false} position={[0, h / 2, 0]}>
        <cylinderGeometry args={[1.2, 1.2, h + 1, 10]} />
      </mesh>
      <mesh material={m.darkMetal} position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.85, 1.05, 0.4, 6]} />
      </mesh>
      <Rod from={[0, 0.4, 0]} to={[0, h - 0.3, 0]} radius={0.09} material={m.brushed} segments={12} />
      {[1.8, 3.4].map((y) => (
        <mesh key={y} material={m.weathered} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.36, 0.04, 8, 20]} />
        </mesh>
      ))}
      {guy.map((g, i) => (
        <Rod key={i} from={[0, 4.2, 0]} to={g} radius={0.015} material={m.cable} />
      ))}
      <Rod from={[-0.6, h - 1, 0]} to={[0.6, h - 1, 0]} radius={0.03} />
      <mesh material={m.amberLight} position={[-0.62, h - 1, 0]}>
        <sphereGeometry args={[0.05, 8, 6]} />
      </mesh>
      <mesh material={m.tealLight} position={[0.62, h - 1, 0]}>
        <sphereGeometry args={[0.05, 8, 6]} />
      </mesh>
      <group position={[0, h, 0]}>
        <mesh material={m.darkMetal} position={[0, -0.35, 0]}>
          <cylinderGeometry args={[0.32, 0.25, 0.2, 16]} />
        </mesh>
        <mesh material={m.glass}>
          <sphereGeometry args={[0.36, 20, 14]} />
        </mesh>
        <mesh ref={head} material={coreMaterial}>
          <sphereGeometry args={[0.12, 14, 10]} />
        </mesh>
        <group ref={reflector}>
          <mesh material={m.brushed} position={[0.18, 0, 0]}>
            <boxGeometry args={[0.03, 0.26, 0.22]} />
          </mesh>
        </group>
        <mesh material={m.darkMetal} position={[0, 0.38, 0]}>
          <cylinderGeometry args={[0.18, 0.32, 0.12, 16]} />
        </mesh>
        <pointLight ref={light} color="#bdf0ff" intensity={2} distance={16} decay={1.6} />
        {[0, 1, 2].map((i) => (
          <mesh key={i} ref={(el) => (waves.current[i] = el)} material={waveMaterials[i]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.5, 0.012, 6, 48]} />
          </mesh>
        ))}
      </group>
      <SceneLabel position={[1.2, h + 0.6, 0]} zone={4} objectKey="contact" code="CB-05" title="Communication Beacon" />
    </group>
  );
}
