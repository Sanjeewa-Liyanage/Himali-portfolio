'use client';

// Original procedural ROV: protective frame, central body with buoyancy block, two front
// lamps, inspection camera, side and vertical thrusters with animated propellers, status
// lights, tether and cable connections. Front of the drone faces local +z.

import { RoundedBox } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  CatmullRomCurve3,
  ConeGeometry,
  Group,
  Mesh,
  Object3D,
  Quaternion,
  SpotLight,
  TubeGeometry,
  Vector3,
} from 'three';
import { dive, isReducedMotion, rt } from '../journey/store';
import { lookCurve } from '../journey/world';
import { emitBubble } from './Bubbles';
import { materials, markTexture } from './materials';
import { Rod } from './parts';
import { poseFor } from './pose';

const RAIL_RADIUS = 0.022;

function Rail({ from, to }: { from: [number, number, number]; to: [number, number, number] }) {
  return <Rod from={from} to={to} radius={RAIL_RADIUS} />;
}

// Frame rail end points, defined once.
const FRAME: [[number, number, number], [number, number, number]][] = (() => {
  const x = 0.44;
  const yT = 0.2;
  const yB = -0.26;
  const zF = 0.5;
  const zB = -0.5;
  const out: [[number, number, number], [number, number, number]][] = [];
  for (const sx of [-x, x]) {
    out.push([[sx, yT, zF], [sx, yT, zB]]);
    out.push([[sx, yB, zF], [sx, yB, zB]]);
    out.push([[sx, yT, zF], [sx, yB, zF]]);
    out.push([[sx, yT, zB], [sx, yB, zB]]);
  }
  out.push([[-x, yB, zF], [x, yB, zF]]);
  out.push([[-x, yB, zB], [x, yB, zB]]);
  out.push([[-x, yT, zB], [x, yT, zB]]);
  // Skids
  out.push([[-0.3, -0.34, 0.46], [-0.3, -0.34, -0.46]]);
  out.push([[0.3, -0.34, 0.46], [0.3, -0.34, -0.46]]);
  out.push([[-0.3, -0.34, 0.2], [-0.36, yB, 0.2]]);
  out.push([[0.3, -0.34, 0.2], [0.36, yB, 0.2]]);
  out.push([[-0.3, -0.34, -0.3], [-0.36, yB, -0.3]]);
  out.push([[0.3, -0.34, -0.3], [0.36, yB, -0.3]]);
  return out;
})();

function Thruster({
  position,
  axis,
  propRef,
}: {
  position: [number, number, number];
  axis: 'z' | 'y';
  propRef: (g: Group | null) => void;
}) {
  const m = materials();
  const rot: [number, number, number] = axis === 'z' ? [0, 0, 0] : [Math.PI / 2, 0, 0];
  return (
    <group position={position} rotation={rot}>
      <mesh material={m.darkMetal}>
        <torusGeometry args={[0.1, 0.026, 8, 20]} />
      </mesh>
      <mesh material={m.darkMetal} position={[0, 0, -0.06]}>
        <cylinderGeometry args={[0.035, 0.045, 0.09, 10]} />
      </mesh>
      <group ref={propRef}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} material={m.brushed} rotation={[0.35, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0]}>
            <boxGeometry args={[0.018, 0.16, 0.006]} />
          </mesh>
        ))}
        <mesh material={m.foam} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.03, 8]} />
        </mesh>
      </group>
    </group>
  );
}

export function Drone({ mobile }: { mobile: boolean }) {
  const m = materials();
  const camera = useThree((s) => s.camera);

  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const spot = useRef<SpotLight>(null);
  const beam = useRef<Mesh>(null);
  const lampL = useRef<Mesh>(null);
  const lampR = useRef<Mesh>(null);
  const blink = useRef<Mesh>(null);
  const props = useRef<(Group | null)[]>([]);
  const sim = useRef({
    init: false,
    pos: new Vector3(2.2, -2.6, 4.5),
    prev: new Vector3(),
    vel: new Vector3(),
    aim: new Vector3(0.6, -2.7, 0),
    desired: new Vector3(),
    tmp: new Vector3(),
    right: new Vector3(),
    up: new Vector3(),
    q: new Quaternion(),
    look: new Object3D(),
    spin: 0,
    lamp: 0,
    emit: 0,
  });

  const spotTarget = useMemo(() => new Object3D(), []);
  const beamGeometry = useMemo(() => {
    const g = new ConeGeometry(1, 1, 24, 1, true);
    g.translate(0, -0.5, 0);
    g.rotateX(-Math.PI / 2); // apex at origin, opening towards +z
    return g;
  }, []);
  const tether = useMemo(() => {
    const curve = new CatmullRomCurve3([
      new Vector3(0, 0.3, -0.45),
      new Vector3(0, 0.7, -1.1),
      new Vector3(0.2, 1.6, -1.8),
      new Vector3(0.1, 3.2, -2.4),
      new Vector3(-0.2, 6, -3),
    ]);
    return new TubeGeometry(curve, 40, 0.014, 6, false);
  }, []);

  useFrame((state, delta) => {
    const s = sim.current;
    const g = root.current;
    const b = body.current;
    if (!g || !b) return;
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const d = dive.get();
    const reduced = isReducedMotion(d);
    const pose = d.mode !== 'exploring' ? poseFor(d.target) : null;

    // Desired position: a guide offset in camera space, or beside the inspected object.
    s.right.setFromMatrixColumn(camera.matrixWorld, 0);
    s.up.setFromMatrixColumn(camera.matrixWorld, 1);
    if (pose) {
      s.desired.copy(pose.drone);
    } else {
      const offset = mobile ? s.tmp.set(0.75, 2.3, -7.4) : s.tmp.set(2.5, 1.55, -5.8);
      s.desired.copy(offset).applyMatrix4(camera.matrixWorld);
    }
    if (!s.init || s.pos.distanceToSquared(s.desired) > 900) {
      s.pos.copy(s.desired);
      s.init = true;
    }
    s.prev.copy(s.pos);
    s.pos.lerp(s.desired, 1 - Math.exp(-(pose ? 2.4 : 2.0) * dt));
    s.vel.subVectors(s.pos, s.prev).divideScalar(Math.max(dt, 1e-4));
    g.position.copy(s.pos);
    if (!reduced) g.position.y += Math.sin(t * 1.05) * 0.05;

    // Aim: area focus point plus a gentle pointer offset, or the inspected object.
    const aimTarget = s.tmp;
    if (pose) {
      aimTarget.copy(pose.light);
    } else {
      lookCurve.getPoint(rt.camU, aimTarget);
      if (!mobile) {
        aimTarget.addScaledVector(s.right, rt.pointerX * 2.2).addScaledVector(s.up, rt.pointerY * 1.2);
      }
    }
    s.aim.lerp(aimTarget, 1 - Math.exp(-3 * dt));
    // Limit pitch so the drone tilts towards its target instead of pointing straight down.
    s.look.position.copy(g.position);
    s.desired.copy(s.aim);
    const horizontal = Math.hypot(s.aim.x - g.position.x, s.aim.z - g.position.z);
    const maxDy = Math.max(horizontal, 0.5) * 0.55;
    s.desired.y = g.position.y + Math.max(-maxDy, Math.min(maxDy, s.aim.y - g.position.y));
    s.look.lookAt(s.desired);
    g.quaternion.slerp(s.look.quaternion, 1 - Math.exp(-3 * dt));

    // Steering tilt from lateral velocity and buoyancy roll.
    const lateral = s.vel.dot(s.right);
    const vertical = s.vel.y;
    const tiltScale = reduced ? 0.3 : 1;
    b.rotation.z += (-lateral * 0.12 * tiltScale + (reduced ? 0 : Math.sin(t * 0.7) * 0.03) - b.rotation.z) * Math.min(1, dt * 3);
    b.rotation.x += (vertical * 0.08 * tiltScale - b.rotation.x) * Math.min(1, dt * 3);

    // Propellers.
    const speed = s.vel.length();
    s.spin += dt * (reduced ? 4 : 10 + speed * 30);
    props.current.forEach((p, i) => {
      if (p) p.rotation.z = s.spin * (i % 2 ? -1 : 1);
    });

    // Lamps and spotlight.
    s.lamp += ((d.lightsOn ? 1 : 0) - s.lamp) * Math.min(1, dt * 2.5);
    const lampOn = s.lamp > 0.5;
    if (lampL.current) lampL.current.material = lampOn ? m.lampOn : m.lampOff;
    if (lampR.current) lampR.current.material = lampOn ? m.lampOn : m.lampOff;
    if (spot.current) {
      spot.current.position.copy(g.position);
      spot.current.intensity = s.lamp * (pose ? 95 : 70);
      spotTarget.position.copy(s.aim);
    }
    rt.lightPos[0] = g.position.x;
    rt.lightPos[1] = g.position.y;
    rt.lightPos[2] = g.position.z;
    s.right.subVectors(s.aim, g.position).normalize();
    rt.lightDir[0] = s.right.x;
    rt.lightDir[1] = s.right.y;
    rt.lightDir[2] = s.right.z;
    rt.lightOn = s.lamp;
    if (beam.current) {
      const dist = Math.min(g.position.distanceTo(s.aim), 14);
      beam.current.visible = !d.lowEffects && s.lamp > 0.05;
      beam.current.scale.set(dist * 0.42, dist * 0.42, dist);
      (beam.current.material as typeof m.beam).opacity = 0.045 * s.lamp;
    }
    if (blink.current) blink.current.visible = Math.sin(t * 3.2) > 0.55 || reduced;

    // Movement bubbles from the thrusters, plus an occasional idle bubble.
    s.emit += dt * (speed > 0.25 ? Math.min(speed * 6, 18) : 0.6);
    while (s.emit > 1) {
      s.emit -= 1;
      const side = Math.random() > 0.5 ? 0.48 : -0.48;
      s.tmp.set(side, 0, -0.2).applyQuaternion(g.quaternion).add(g.position);
      emitBubble(s.tmp.x, s.tmp.y, s.tmp.z, 0.025);
    }
  });

  const mark = markTexture('SL-01', 'ARCHIVE ROV');

  return (
    <>
      <primitive object={spotTarget} />
      <spotLight
        ref={spot}
        target={spotTarget}
        angle={0.42}
        penumbra={0.75}
        distance={32}
        decay={1.4}
        color="#DDF7FF"
        intensity={0}
      />
      <group ref={root} scale={mobile ? 0.8 : 1}>
          <mesh ref={beam} geometry={beamGeometry} material={m.beam} position={[0, 0, 0.5]} renderOrder={2} />
          <group ref={body}>
            {/* Central pressure housing */}
            <RoundedBox args={[0.6, 0.3, 0.78]} radius={0.06} smoothness={3} material={m.darkMetal} position={[0, -0.05, 0]} />
            {/* Buoyancy block */}
            <RoundedBox args={[0.74, 0.17, 0.9]} radius={0.05} smoothness={3} material={m.foam} position={[0, 0.2, 0]} />
            {/* Identification marks */}
            <mesh position={[0.372, 0.2, 0.05]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.34, 0.12]} />
              <meshStandardMaterial map={mark} roughness={0.7} />
            </mesh>
            <mesh position={[-0.372, 0.2, 0.05]} rotation={[0, -Math.PI / 2, 0]}>
              <planeGeometry args={[0.34, 0.12]} />
              <meshStandardMaterial map={mark} roughness={0.7} />
            </mesh>
            {/* Protective frame */}
            {FRAME.map(([a, c], i) => (
              <Rail key={i} from={a} to={c} />
            ))}
            {/* Front guard bar */}
            <mesh material={m.brushed} position={[0, -0.04, 0.53]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.4, 0.016, 6, 24, Math.PI]} />
            </mesh>
            {/* Lamps */}
            {[-0.2, 0.2].map((x, i) => (
              <group key={x} position={[x, 0.01, 0.42]}>
                <mesh material={m.brushed} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.068, 0.06, 0.1, 14]} />
                </mesh>
                <mesh ref={i === 0 ? lampL : lampR} material={m.lampOff} position={[0, 0, 0.052]}>
                  <circleGeometry args={[0.056, 16]} />
                </mesh>
                <mesh material={m.rubber} position={[0, 0, 0.048]}>
                  <torusGeometry args={[0.06, 0.008, 6, 16]} />
                </mesh>
              </group>
            ))}
            {/* Inspection camera */}
            <group position={[0, -0.13, 0.4]}>
              <mesh material={m.glass}>
                <sphereGeometry args={[0.085, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
              </mesh>
              <mesh material={m.lens} rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]}>
                <cylinderGeometry args={[0.03, 0.035, 0.05, 12]} />
              </mesh>
              <mesh material={m.tealLight} position={[0, 0, 0.057]}>
                <circleGeometry args={[0.012, 10]} />
              </mesh>
            </group>
            {/* Side thrusters */}
            <Thruster position={[0.52, -0.04, -0.18]} axis="z" propRef={(g) => (props.current[0] = g)} />
            <Thruster position={[-0.52, -0.04, -0.18]} axis="z" propRef={(g) => (props.current[1] = g)} />
            {/* Vertical thruster through the buoyancy block */}
            <Thruster position={[0, 0.31, -0.22]} axis="y" propRef={(g) => (props.current[2] = g)} />
            {/* Cable connections to thrusters */}
            <Rail from={[0.3, -0.04, -0.18]} to={[0.43, -0.04, -0.18]} />
            <Rail from={[-0.3, -0.04, -0.18]} to={[-0.43, -0.04, -0.18]} />
            <mesh material={m.rubber} position={[0, 0.3, -0.42]}>
              <cylinderGeometry args={[0.035, 0.035, 0.08, 10]} />
            </mesh>
            <mesh geometry={tether} material={m.cable} />
            {/* Status lights */}
            <mesh material={m.tealLight} position={[0.25, 0.3, -0.38]}>
              <sphereGeometry args={[0.018, 8, 6]} />
            </mesh>
            <mesh ref={blink} material={m.amberLight} position={[-0.25, 0.3, -0.38]}>
              <sphereGeometry args={[0.018, 8, 6]} />
            </mesh>
          </group>
        </group>
    </>
  );
}
