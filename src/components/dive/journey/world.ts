// Route and world layout for the dive. Pure data + maths; no React.
// Units are metres. y = 0 is the ocean surface; the route descends to about -74 m.

import { CatmullRomCurve3, Vector3 } from 'three';
import type { Target } from './store';
import { ZONE_COUNT } from './zones';

export { ZONES, ZONE_COUNT, zoneAt, zoneProgress, targetZone } from './zones';

type V3 = [number, number, number];
const v = (p: V3) => new Vector3(...p);

// Camera keyframes. Even indices are the zone stops, odd indices are travel waypoints
// that bend the route so objects are not lined up on one axis.
const CAMERA: V3[] = [
  [0, -2.2, 9.5],
  [-2, -10, 7],
  [-1.6, -19.8, 5.6],
  [3.4, -28, 4],
  [5.2, -35.6, 4.2],
  [2, -44.5, 3.5],
  [-3.2, -52.4, 2.6],
  [-2.5, -60, 4],
  [-0.4, -67.2, 5.2],
];
const LOOK: V3[] = [
  [0.6, -2.7, 0],
  [-2, -17, -4],
  [-1.4, -23.9, -7],
  [6, -34, -6],
  [7.6, -40, -6.8],
  [-3, -50, -6],
  [-5.6, -55.6, -7.2],
  [0, -66, -8],
  [1.6, -69.6, -8.2],
];

export const cameraCurve = new CatmullRomCurve3(CAMERA.map(v), false, 'centripetal');
export const lookCurve = new CatmullRomCurve3(LOOK.map(v), false, 'centripetal');

/**
 * Maps scroll progress to route position. Each zone stop gets a short dwell so the
 * camera settles at an area before travelling to the next one.
 */
export function routeU(progress: number) {
  const segments = ZONE_COUNT - 1;
  const x = Math.min(Math.max(progress, 0), 1) * segments;
  const i = Math.min(Math.floor(x), segments - 1);
  const f = x - i;
  const t = Math.min(Math.max((f - 0.16) / 0.68, 0), 1);
  const eased = t * t * (3 - 2 * t);
  return (i + eased) / segments;
}

// ---------------------------------------------------------------------------
// Object placement
// ---------------------------------------------------------------------------

export const SURFACE_STATION = { position: [4.6, -0.2, -3.2] as V3, cage: [4.6, -3.6, -3.2] as V3 };

export const CAPSULES: { position: V3 }[] = [
  { position: [-6.2, -25.2, -7.6] },
  { position: [-1.1, -25.9, -10.6] },
  { position: [3.8, -24.9, -7] },
];

export const LOG_STATIONS: { position: V3; yaw: number }[] = [
  { position: [5.4, -40.8, -6.2], yaw: 0.35 },
  { position: [9.8, -40.1, -8.6], yaw: -0.25 },
  { position: [3.2, -41.3, -3.6], yaw: 0.5 },
  { position: [12, -41.5, -5.2], yaw: -0.5 },
];

export const SKILL_STATION = { position: [-5.6, -57.2, -7.4] as V3, radius: 3.1 };

export const BEACON = { position: [1.6, -73, -8.6] as V3, height: 6.2 };

/** Camera pose stop for each zone, used by the camera rig when nothing is focused. */
export const stopCamera = (zone: number) => v(CAMERA[zone * 2]);

export interface InspectPose {
  camera: Vector3;
  look: Vector3;
  /** Where the drone hovers while illuminating the object. */
  drone: Vector3;
  /** Point the drone's spotlight aims at. */
  light: Vector3;
}

function poseAround(center: V3, lookY: number, offset: V3, droneOffset: V3): InspectPose {
  const c = v(center);
  return {
    camera: c.clone().add(v(offset)),
    look: c.clone().add(new Vector3(0, lookY, 0)),
    drone: c.clone().add(v(droneOffset)),
    light: c.clone().add(new Vector3(0, lookY, 0)),
  };
}

export function skillModulePosition(index: number, count: number): Vector3 {
  const a = -Math.PI * 1.02 + (index / Math.max(count - 1, 1)) * Math.PI * 1.04;
  const [x, y, z] = SKILL_STATION.position;
  const r = SKILL_STATION.radius + (index % 2) * 0.9;
  return new Vector3(x + Math.cos(a) * r, y + 0.1 + (index % 3) * 0.12, z + Math.sin(a) * r + 0.6);
}

/** Inspection pose for a focus target. Returns null for targets with no 3D object. */
export function inspectPose(target: Target, skillGroupIndex = -1, skillGroupCount = 1): InspectPose | null {
  switch (target.kind) {
    case 'about':
      return poseAround(SURFACE_STATION.cage, 0.2, [-1.8, 0.6, 5.2], [-1.5, 0.9, 0.8]);
    case 'capsule': {
      const c = CAPSULES[target.index];
      if (!c) return null;
      return poseAround(c.position, 1.25, [0.25, 1.9, 4.6], [-1.55, 2.3, 0.5]);
    }
    case 'log': {
      const l = LOG_STATIONS[target.index];
      if (!l) return null;
      return poseAround(l.position, 0.8, [-0.8, 1.5, 3.8], [1.25, 2.0, 0.3]);
    }
    case 'skills': {
      if (skillGroupIndex >= 0) {
        const m = skillModulePosition(skillGroupIndex, skillGroupCount);
        const p: V3 = [m.x, m.y, m.z];
        return poseAround(p, 0.4, [0.6, 1.8, 4.4], [-1.1, 1.5, 0.3]);
      }
      return poseAround(SKILL_STATION.position, 0.8, [0.5, 3.2, 7.6], [-2, 2.5, 1]);
    }
    case 'contact':
      return poseAround(BEACON.position, BEACON.height * 0.78, [-0.8, 5.6, 8.6], [-1.9, 5.2, 1]);
    case 'record':
      return null;
  }
}

/** Depth in metres shown by the gauge for a camera y position. */
export const depthFromY = (y: number) => Math.max(0, -y);
