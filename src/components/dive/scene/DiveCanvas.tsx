'use client';

// The single persistent full-screen canvas. Loaded on the client only (see DeepSeaArchive).

import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import { usePortfolio } from '../PortfolioContext';
import { dive, rt, useDive } from '../journey/store';
import { NARROW_QUERY, useMedia } from '../useMedia';
import { GuideCable, MarineSnow } from './Atmosphere';
import { Bubbles } from './Bubbles';
import { Capsule } from './Capsule';
import { CameraRig } from './CameraRig';
import { Drone } from './Drone';
import { MarineLife } from './life/MarineLife';
import { Ocean } from './Ocean';
import { Beacon, LogStation, SkillStation, SurfaceStation } from './Stations';
import { LOG_STATIONS } from '../journey/world';
import { setSkillGroups } from './pose';

export default function DiveCanvas() {
  const portfolio = usePortfolio();
  setSkillGroups(portfolio.skillGroups);
  const lowEffects = useDive((s) => s.lowEffects);
  const textView = useDive((s) => s.textView);
  const mobile = useMedia(NARROW_QUERY);
  const [dprCap, setDprCap] = useState(1.75);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      rt.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      rt.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointermove', onPointer, { passive: true });
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointermove', onPointer);
    };
  }, []);

  // Pause rendering when the tab is hidden or the text view replaces the scene.
  const frameloop = hidden || textView ? 'never' : 'always';
  const logs = portfolio.experience.slice(0, LOG_STATIONS.length);

  return (
    <Canvas
      className="dive-canvas"
      frameloop={frameloop}
      dpr={[1, lowEffects ? 1 : dprCap]}
      camera={{ fov: mobile ? 58 : 45, near: 0.1, far: 400, position: [0, -2.2, 9.5] }}
      gl={{ antialias: !lowEffects, powerPreference: 'high-performance', alpha: false }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          dive.set({ renderer: 'error', rendererError: 'The graphics context was lost.' });
        });
        gl.domElement.setAttribute('aria-hidden', 'true');
        dive.set({ renderer: 'ready' });
      }}
    >
      <fogExp2 attach="fog" args={['#0e4352', 0.03]} />
      <PerformanceMonitor onDecline={() => setDprCap(1)} />
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#bfefff" scale={[20, 20, 1]} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="ring" intensity={0.8} color="#1C6570" scale={6} position={[-6, 1, 4]} />
        <Lightformer form="rect" intensity={0.5} color="#E5AD59" scale={[3, 1, 1]} position={[6, 0, -4]} />
      </Environment>

      <CameraRig mobile={mobile} />
      <Ocean lowEffects={lowEffects} experienceCount={portfolio.experience.length} />
      <MarineSnow count={lowEffects ? 500 : mobile ? 900 : 1700} />
      <MarineLife lowEffects={lowEffects} mobile={mobile} />
      <GuideCable />
      <Bubbles />
      <Drone mobile={mobile} />

      <SurfaceStation />
      {portfolio.capsules.map((slot, i) => (
        <Capsule key={slot.code} slot={slot} index={i} />
      ))}
      {logs.map((entry, i) => (
        <LogStation key={entry.id} entry={entry} index={i} />
      ))}
      <SkillStation groups={portfolio.skillGroups} />
      <Beacon />
    </Canvas>
  );
}
