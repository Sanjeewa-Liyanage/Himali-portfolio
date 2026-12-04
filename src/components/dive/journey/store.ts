'use client';

// Shared journey state.
//
// Two layers:
//  - `dive` store: values that change occasionally (zone, interaction mode, focus target,
//    settings). React reads it through useDive(); scene code may read dive.get() per frame.
//  - `rt` (runtime): values that change every frame or every scroll event (route progress,
//    pointer). Never stored in React state.

import { useSyncExternalStore } from 'react';

export type InteractionMode = 'exploring' | 'focusing' | 'reading';

export type Target =
  | { kind: 'about' }
  | { kind: 'capsule'; index: number }
  | { kind: 'record'; id: string }
  | { kind: 'log'; index: number }
  | { kind: 'skills'; groupId: string | null }
  | { kind: 'contact' };

export type RendererStatus = 'checking' | 'loading' | 'ready' | 'unsupported' | 'error';

export interface DiveState {
  /** Active area on the route, 0..4, derived from the shared journey progress. */
  zone: number;
  mode: InteractionMode;
  target: Target | null;
  /** Key of an object highlighted by pointer hover or keyboard focus. */
  highlight: string | null;
  /** Capsule keys that have been opened at least once. */
  visited: string[];
  lightsOn: boolean;
  beaconActive: boolean;
  textView: boolean;
  lowEffects: boolean;
  systemReducedMotion: boolean;
  motionOverride: 'reduced' | 'full' | null;
  sound: boolean;
  renderer: RendererStatus;
  rendererError: string | null;
  /** True while the camera is still travelling towards the route position. */
  travelling: boolean;
}

const initial: DiveState = {
  zone: 0,
  mode: 'exploring',
  target: null,
  highlight: null,
  visited: [],
  lightsOn: false,
  beaconActive: false,
  textView: false,
  lowEffects: false,
  systemReducedMotion: false,
  motionOverride: null,
  sound: false,
  renderer: 'checking',
  rendererError: null,
  travelling: false,
};

let state: DiveState = initial;
const listeners = new Set<() => void>();

export const dive = {
  get: () => state,
  set(patch: Partial<DiveState>) {
    let changed = false;
    for (const key in patch) {
      const k = key as keyof DiveState;
      if (!Object.is(state[k], patch[k])) {
        changed = true;
        break;
      }
    }
    if (!changed) return;
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

const getServerSnapshot = () => initial;

export function useDive<T>(selector: (s: DiveState) => T): T {
  return useSyncExternalStore(
    dive.subscribe,
    () => selector(state),
    () => selector(getServerSnapshot()),
  );
}

export function isReducedMotion(s: DiveState = state) {
  return s.motionOverride ? s.motionOverride === 'reduced' : s.systemReducedMotion;
}

export function targetKey(t: Target | null): string | null {
  if (!t) return null;
  switch (t.kind) {
    case 'about':
    case 'contact':
      return t.kind;
    case 'capsule':
    case 'log':
      return `${t.kind}:${t.index}`;
    case 'record':
      return `record:${t.id}`;
    case 'skills':
      return `skills:${t.groupId ?? 'all'}`;
  }
}

/** Per-frame runtime values. Mutated directly; never triggers React renders. */
export const rt = {
  /** Scroll-derived journey progress, 0..1 (the shared journey progress value). */
  progress: 0,
  /** Camera position along the route, 0..1. Follows `progress` smoothly. */
  camU: 0,
  /** Max route speed in route units per second for the current transition. */
  maxSpeed: 0.35,
  /** When true, the camera jumps to its target on the next frame (skip / reduced motion). */
  snap: false,
  /** Blend between route view (0) and inspection view (1). */
  inspect: 0,
  /** Seconds spent in the focusing state. */
  focusTime: 0,
  /** Normalised pointer position, -1..1. */
  pointerX: 0,
  pointerY: 0,
  /** Current camera depth in metres (positive), for the depth gauge. */
  depth: 0,
  /** Scroll position saved when an object is opened. */
  savedScroll: 0,
  /** Drone spotlight, shared with particle shading. */
  lightPos: [0, 0, 0] as [number, number, number],
  lightDir: [0, 0, -1] as [number, number, number],
  lightOn: 0,
  /** Element to restore focus to when a panel closes. */
  opener: null as HTMLElement | null,
};
