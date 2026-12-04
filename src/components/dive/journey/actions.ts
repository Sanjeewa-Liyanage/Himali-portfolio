'use client';

// Journey actions. All camera movement is driven by one controller (scene/CameraRig) that
// reads the shared progress value; these functions only change that value and the
// interaction state, so scrolling, navigation and object selection never compete.

import { dive, isReducedMotion, rt, targetKey, type Target } from './store';
import { ZONES, zoneAt, zoneProgress } from './zones';

const VISITED_KEY = 'deep-sea-archive:visited';

const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

export function readScroll() {
  if (document.documentElement.classList.contains('dive-locked')) return;
  rt.progress = Math.min(1, Math.max(0, window.scrollY / maxScroll()));
  const s = dive.get();
  if (s.textView) return;
  dive.set({ zone: zoneAt(rt.progress), lightsOn: s.lightsOn || rt.progress > 0.02 });
}

function lockScroll() {
  document.documentElement.classList.add('dive-locked');
}

function unlockScroll() {
  document.documentElement.classList.remove('dive-locked');
}

function scrollToProgress(progress: number) {
  window.scrollTo({ top: progress * maxScroll(), behavior: 'instant' });
  rt.progress = progress;
}

/** Direct navigation to an area. Cancels any open object or running transition. */
export function goToZone(zone: number, opts: { cinematic?: boolean } = {}) {
  const s = dive.get();
  if (s.textView) {
    const el = document.getElementById(`text-${ZONES[zone].id}`);
    el?.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    el?.focus({ preventScroll: true });
    return;
  }
  if (s.mode !== 'exploring') closeTarget({ restoreFocus: false, restoreScroll: false });
  rt.maxSpeed = opts.cinematic ? 0.1 : 0.42;
  if (isReducedMotion()) rt.snap = true;
  scrollToProgress(zoneProgress(zone));
  dive.set({ zone, lightsOn: s.lightsOn || zone > 0 });
}

export function beginDive() {
  dive.set({ lightsOn: true });
  goToZone(1, { cinematic: true });
}

export function skipTransition() {
  rt.snap = true;
}

export function openTarget(target: Target, opener?: HTMLElement | null) {
  const s = dive.get();
  if (s.mode === 'exploring') {
    rt.savedScroll = window.scrollY;
    const active = document.activeElement;
    rt.opener = opener ?? (active instanceof HTMLElement && active !== document.body ? active : null);
  }
  lockScroll();
  rt.focusTime = 0;
  const canAnimate = !s.textView && s.renderer === 'ready' && !isReducedMotion() && target.kind !== 'record';
  dive.set({
    target,
    mode: canAnimate ? 'focusing' : 'reading',
    lightsOn: true,
    highlight: null,
    beaconActive: s.beaconActive || target.kind === 'contact',
  });
}

export function closeTarget({ restoreFocus = true, restoreScroll = true } = {}) {
  const s = dive.get();
  if (s.mode === 'exploring') return;
  const key = targetKey(s.target);
  let visited = s.visited;
  if (s.target?.kind === 'capsule' && key && !visited.includes(key)) {
    visited = [...visited, key];
    try {
      sessionStorage.setItem(VISITED_KEY, JSON.stringify(visited));
    } catch {
      /* storage unavailable: visited markers last for this page view only */
    }
  }
  dive.set({ mode: 'exploring', target: null, visited });
  if (!s.textView) unlockScroll();
  if (restoreScroll && !s.textView) {
    window.scrollTo({ top: rt.savedScroll, behavior: 'instant' });
    readScroll();
  }
  if (restoreFocus) {
    const opener = rt.opener;
    requestAnimationFrame(() => {
      const fallback = key ? document.querySelector<HTMLElement>(`[data-target="${key}"]`) : null;
      const el = opener && opener.isConnected && opener.offsetParent !== null ? opener : fallback;
      el?.focus({ preventScroll: true });
    });
  }
  rt.opener = null;
}

export function loadVisited() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(VISITED_KEY) ?? '[]');
    if (Array.isArray(stored)) dive.set({ visited: stored.filter((k) => typeof k === 'string') });
  } catch {
    /* ignore */
  }
}

export function setTextView(on: boolean) {
  const s = dive.get();
  if (on === s.textView) return;
  if (s.mode !== 'exploring') closeTarget({ restoreFocus: false });
  if (on) {
    rt.savedScroll = window.scrollY;
    dive.set({ textView: true });
    requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('text-view-heading')?.focus();
    });
  } else {
    dive.set({ textView: false });
    requestAnimationFrame(() => {
      window.scrollTo({ top: rt.savedScroll, behavior: 'instant' });
      rt.snap = true;
      readScroll();
    });
  }
}

export function setHighlight(key: string | null) {
  dive.set({ highlight: key });
}
