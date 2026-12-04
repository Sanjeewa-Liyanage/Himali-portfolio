'use client';

import { Html } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useMemo, type ReactNode } from 'react';
import { openTarget, setHighlight } from '../journey/actions';
import { dive, targetKey, useDive, type Target } from '../journey/store';

/** Pointer handlers for a selectable object. Keyboard users get matching HTML buttons. */
export function useSelectable(target: Target) {
  const key = targetKey(target)!;
  return useMemo(
    () => ({
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (dive.get().mode !== 'exploring') return;
        document.body.style.cursor = '';
        openTarget(target, null);
      },
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        if (dive.get().mode !== 'exploring') return;
        document.body.style.cursor = 'pointer';
        setHighlight(key);
      },
      onPointerOut: () => {
        document.body.style.cursor = '';
        if (dive.get().highlight === key) setHighlight(null);
      },
    }),
    // target is a fresh object each render; its key identifies it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
}

/** Small equipment label next to an object. Decorative: the same names exist as HTML buttons. */
export function SceneLabel({
  position,
  zone,
  objectKey,
  code,
  title,
  status,
  children,
}: {
  position: [number, number, number];
  zone: number;
  objectKey: string;
  code: string;
  title: string;
  status?: 'visited' | 'active' | null;
  children?: ReactNode;
}) {
  const visible = useDive((s) => s.zone === zone && s.mode === 'exploring' && !s.textView);
  const highlighted = useDive((s) => s.highlight === objectKey);
  if (!visible) return null;
  return (
    <Html position={position} center zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
      <div className="scene-label" aria-hidden="true" data-active={highlighted ? 'true' : undefined}>
        <span className="scene-label__code">
          {status && <i className={`scene-label__dot scene-label__dot--${status}`} />}
          {code}
        </span>
        <span className="scene-label__title">{title}</span>
        {children}
      </div>
    </Html>
  );
}
