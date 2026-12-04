'use client';

import { useMemo } from 'react';
import { Material, Quaternion, Vector3 } from 'three';
import { materials } from './materials';

type V3 = [number, number, number];

/** A cylinder spanning two points: rails, struts, cables and links. */
export function Rod({
  from,
  to,
  radius = 0.022,
  material,
  segments = 8,
}: {
  from: V3;
  to: V3;
  radius?: number;
  material?: Material;
  segments?: number;
}) {
  const [ax, ay, az] = from;
  const [bx, by, bz] = to;
  const { position, quaternion, length } = useMemo(() => {
    const a = new Vector3(ax, ay, az);
    const b = new Vector3(bx, by, bz);
    const dir = b.clone().sub(a);
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.clone().normalize());
    return { position: a.add(b).multiplyScalar(0.5), quaternion: q, length: dir.length() };
  }, [ax, ay, az, bx, by, bz]);
  return (
    <mesh position={position} quaternion={quaternion} material={material ?? materials().brushed}>
      <cylinderGeometry args={[radius, radius, length, segments]} />
    </mesh>
  );
}
