'use client';

import { goToZone, setTextView } from '../journey/actions';
import { dive, isReducedMotion, useDive } from '../journey/store';
import { ZONES } from '../journey/zones';
import { setSound } from '../audio';

export function TopBar({ name }: { name: string }) {
  const zone = useDive((s) => s.zone);
  const textView = useDive((s) => s.textView);
  const lowEffects = useDive((s) => s.lowEffects);
  const sound = useDive((s) => s.sound);
  const reduced = useDive((s) => isReducedMotion(s));
  const forcedText = useDive((s) => s.renderer === 'unsupported' || s.renderer === 'error');

  return (
    <header className="topbar">
      <a
        className="topbar__brand"
        href="#about"
        onClick={(e) => {
          e.preventDefault();
          goToZone(0);
        }}
      >
        <span className="mono">SL / DSA</span>
        <span className="topbar__name">{name}</span>
      </a>

      <nav aria-label="Sections" className="topbar__nav">
        <ul>
          {ZONES.map((z, i) => (
            <li key={z.id}>
              <a
                href={`#text-${z.id}`}
                aria-current={!textView && zone === i ? 'location' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  goToZone(i);
                }}
              >
                {z.nav}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="topbar__tools" role="group" aria-label="View options">
        <button
          type="button"
          className="tool"
          aria-pressed={textView}
          disabled={forcedText}
          onClick={() => setTextView(!textView)}
        >
          Text view
        </button>
        <button
          type="button"
          className="tool tool--secondary"
          aria-pressed={lowEffects}
          onClick={() => dive.set({ lowEffects: !lowEffects })}
          hidden={textView}
        >
          Low effects
        </button>
        <button
          type="button"
          className="tool tool--secondary"
          aria-pressed={reduced}
          onClick={() => dive.set({ motionOverride: reduced ? 'full' : 'reduced' })}
          hidden={textView}
        >
          Reduce motion
        </button>
        <button
          type="button"
          className="tool tool--secondary"
          aria-pressed={sound}
          onClick={() => {
            const next = !sound;
            const ok = setSound(next);
            dive.set({ sound: ok ? next : false });
          }}
          hidden={textView}
        >
          Sound {sound ? 'on' : 'off'}
        </button>
      </div>
    </header>
  );
}
