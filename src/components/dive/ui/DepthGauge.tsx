'use client';

import { useEffect, useRef, useState } from 'react';
import { goToZone, skipTransition } from '../journey/actions';
import { dive, rt, useDive } from '../journey/store';
import { OCEAN_ZONES, oceanZoneIndex, realDepth } from '../journey/ocean';
import { ZONES, zoneProgress } from '../journey/zones';

/** Compact depth/progress indicator. Values update through refs, not React state. */
export function DepthGauge() {
  const zone = useDive((s) => s.zone);
  const travelling = useDive((s) => s.travelling && s.mode === 'exploring');
  const depthRef = useRef<HTMLSpanElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const [ocean, setOcean] = useState(0);

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = () => {
      const ready = dive.get().renderer === 'ready';
      const world = ready ? rt.depth : rt.progress * 70 + 2;
      // Scene depth is remapped onto the real water column (0 to 10,935 m).
      const rounded = Math.round(realDepth(world));
      if (rounded !== last && depthRef.current) {
        depthRef.current.textContent = rounded.toLocaleString('en-US');
        last = rounded;
        setOcean(oceanZoneIndex(world));
      }
      if (markerRef.current) markerRef.current.style.top = `${(ready ? rt.camU : rt.progress) * 100}%`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const current = ZONES[zone];
  const sea = OCEAN_ZONES[ocean];
  return (
    <aside className="gauge" aria-label="Dive position">
      <p className="gauge__depth mono" aria-hidden="true">
        <span ref={depthRef}>0</span>
        <span className="gauge__unit">m</span>
      </p>
      <p className="gauge__zone">
        <span className="mono gauge__code">{current.code}</span>
        <span className="sr-only">Current area: </span>
        <span>{current.name}</span>
      </p>
      <div className="gauge__sea" key={sea.id}>
        <p className="gauge__sea-name">
          {sea.common} <span className="mono">· {sea.from.toLocaleString('en-US')}–{sea.to.toLocaleString('en-US')} m</span>
        </p>
        <p className="gauge__sea-light">{sea.light}</p>
        <p className="gauge__sea-life">{sea.life.join(' · ')}</p>
      </div>
      <div className="gauge__track" aria-hidden="true">
        <span className="gauge__rail" />
        {ZONES.map((z, i) => (
          <button
            key={z.id}
            type="button"
            tabIndex={-1}
            className="gauge__stop"
            data-active={i === zone ? 'true' : undefined}
            style={{ top: `${zoneProgress(i) * 100}%` }}
            onClick={() => goToZone(i)}
            title={z.name}
          />
        ))}
        <span ref={markerRef} className="gauge__marker" />
      </div>
      {travelling && (
        <button type="button" className="tool gauge__skip" onClick={skipTransition}>
          Skip transition
        </button>
      )}
      <p className="sr-only" aria-live="polite">
        {current.name}
      </p>
    </aside>
  );
}
