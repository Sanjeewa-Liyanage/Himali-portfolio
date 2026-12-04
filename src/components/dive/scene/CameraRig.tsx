'use client';

// The only camera controller. Follows the shared journey progress along the route and
// blends to an inspection view when an object is focused. Frame-rate independent.

import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { Vector3 } from 'three';
import { dive, isReducedMotion, rt } from '../journey/store';
import { cameraCurve, lookCurve, routeU } from '../journey/world';
import { poseFor } from './pose';

const UP = new Vector3(0, 1, 0);

export function CameraRig({ mobile }: { mobile: boolean }) {
  const work = useRef({
    pos: new Vector3(),
    look: new Vector3(),
    smoothLook: new Vector3(),
    basePos: new Vector3(),
    baseLook: new Vector3(),
    right: new Vector3(),
    dir: new Vector3(),
    init: false,
  });

  useFrame((state, delta) => {
    const w = work.current;
    const camera = state.camera;
    const dt = Math.min(delta, 0.1);
    const d = dive.get();
    const reduced = isReducedMotion(d);
    const t = state.clock.elapsedTime;

    // 1. Route position follows the scroll-derived progress.
    const targetU = routeU(rt.progress);
    const diff = targetU - rt.camU;
    if (rt.snap || reduced || !w.init) {
      rt.camU = targetU;
    } else {
      const step = diff * (1 - Math.exp(-2.6 * dt));
      const max = rt.maxSpeed * dt;
      rt.camU += Math.max(-max, Math.min(max, step));
    }
    const travelling = Math.abs(targetU - rt.camU) > 0.015;
    if (!travelling) rt.maxSpeed = 0.42;
    if (travelling !== d.travelling) dive.set({ travelling });

    cameraCurve.getPoint(rt.camU, w.basePos);
    lookCurve.getPoint(rt.camU, w.baseLook);
    const aspect = state.size.width / Math.max(state.size.height, 1);
    if (aspect < 1) {
      // Narrow screens: step back so the composition still fits.
      w.dir.subVectors(w.basePos, w.baseLook).multiplyScalar(0.55 + 0.45 / Math.max(aspect, 0.45));
      w.basePos.copy(w.baseLook).add(w.dir);
      // Aim lower so objects sit in the upper half, clear of the bottom card.
      w.baseLook.y -= 2.6;
    }
    if (!reduced) {
      w.basePos.x += Math.sin(t * 0.13) * 0.12;
      w.basePos.y += Math.sin(t * 0.21) * 0.08;
    }

    // 2. Inspection blend.
    const pose = d.mode !== 'exploring' ? poseFor(d.target) : null;
    const goal = pose ? 1 : 0;
    if (d.mode === 'focusing') rt.focusTime += dt;
    if (rt.snap || reduced) rt.inspect = goal;
    else rt.inspect += (goal - rt.inspect) * (1 - Math.exp(-2.4 * dt));

    w.pos.copy(w.basePos);
    w.look.copy(w.baseLook);
    if (pose && rt.inspect > 0.001) {
      w.pos.lerp(pose.camera, rt.inspect);
      w.look.lerp(pose.look, rt.inspect);
      // Offset so the object sits beside the detail panel rather than behind it.
      w.right.subVectors(w.look, w.pos).cross(UP).normalize();
      if (mobile) w.look.addScaledVector(UP, -1.7 * rt.inspect);
      else w.look.addScaledVector(w.right, 1.05 * rt.inspect);
    } else if (!pose && rt.inspect > 0.001) {
      // Returning: keep blending from wherever the camera is.
      w.pos.lerp(camera.position, rt.inspect);
    }
    if (d.mode === 'focusing' && (rt.inspect > 0.96 || rt.focusTime > 2.2) && rt.focusTime > 1.1) {
      dive.set({ mode: 'reading' });
    }

    if (!w.init || rt.snap) {
      w.smoothLook.copy(w.look);
      w.init = true;
    } else {
      w.smoothLook.lerp(w.look, 1 - Math.exp(-6 * dt));
    }
    camera.position.copy(w.pos);
    camera.lookAt(w.smoothLook);
    rt.depth = Math.max(0, -camera.position.y);
    rt.snap = false;
  });

  return null;
}
