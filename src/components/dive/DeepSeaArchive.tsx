'use client';

// Root of the Deep-Sea Archive. Owns global listeners and composes the persistent canvas
// with the HTML layer (navigation, area panels, detail dialog, text view).

import dynamic from 'next/dynamic';
import { Component, useEffect, type ReactNode } from 'react';
import type { PortfolioContent } from '@/content/types';
import { PortfolioProvider } from './PortfolioContext';
import { setSound, suspendSound } from './audio';
import { closeTarget, loadVisited, readScroll, setTextView } from './journey/actions';
import { dive, useDive } from './journey/store';
import { DepthGauge } from './ui/DepthGauge';
import { DetailDialog } from './ui/DetailDialog';
import { TextView } from './ui/TextView';
import { TopBar } from './ui/TopBar';
import { IntroPanel, ZoneCard } from './ui/ZonePanels';

const DiveCanvas = dynamic(() => import('./scene/DiveCanvas'), { ssr: false });

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('3D scene failed:', error);
    const message = error instanceof Error ? error.message : null;
    dive.set({ renderer: 'error', rendererError: message, textView: true });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

// Without JavaScript the 3D dive cannot run: show the text view instead.
const NOSCRIPT_CSS =
  '.textview[hidden]{display:block!important}.dive-track,.dive-ui,.gauge,.scene-status,.dive-stage,.topbar__tools,.skip-link{display:none!important}';

function SceneStatus() {
  const renderer = useDive((s) => s.renderer);
  if (renderer !== 'loading' && renderer !== 'checking') return null;
  return (
    <p className="scene-status mono" role="status">
      <i aria-hidden="true" /> Loading 3D scene…
    </p>
  );
}

export default function DeepSeaArchive({ content: portfolio }: { content: PortfolioContent }) {
  const textView = useDive((s) => s.textView);
  const renderer = useDive((s) => s.renderer);

  useEffect(() => {
    loadVisited();
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency ?? 8;
    const webgl = hasWebGL();
    dive.set({
      lowEffects: coarse || cores <= 4,
      renderer: webgl ? 'loading' : 'unsupported',
      textView: webgl ? dive.get().textView : true,
    });

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotion = () => dive.set({ systemReducedMotion: motion.matches });
    onMotion();
    motion.addEventListener('change', onMotion);

    readScroll();
    window.addEventListener('scroll', readScroll, { passive: true });
    window.addEventListener('resize', readScroll);

    const onKey = (e: KeyboardEvent) => {
      // Escape while the camera is still moving in (the dialog handles it once open).
      if (e.key === 'Escape' && dive.get().mode === 'focusing') {
        e.preventDefault();
        closeTarget();
      }
    };
    window.addEventListener('keydown', onKey);
    const onVisibility = () => suspendSound(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      motion.removeEventListener('change', onMotion);
      window.removeEventListener('scroll', readScroll);
      window.removeEventListener('resize', readScroll);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
      setSound(false);
    };
  }, []);

  const showCanvas = renderer === 'loading' || renderer === 'ready';

  return (
    <PortfolioProvider value={portfolio}>
      <noscript>
        <style>{NOSCRIPT_CSS}</style>
      </noscript>
      <a
        href="#text-view"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          setTextView(true);
        }}
      >
        Skip to text view
      </a>

      {showCanvas && (
        <div className="dive-stage" aria-hidden="true" hidden={textView}>
          <SceneBoundary>
            <DiveCanvas />
          </SceneBoundary>
        </div>
      )}
      <div className="dive-vignette" aria-hidden="true" hidden={textView} />

      <TopBar name={portfolio.profile.name} />

      {!textView && (
        <>
          <main className="dive-ui" id="dive">
            <IntroPanel content={portfolio} />
            <ZoneCard content={portfolio} />
          </main>
          <DepthGauge />
          <SceneStatus />
          <div className="dive-track" aria-hidden="true" />
        </>
      )}

      <TextView content={portfolio} />
      <DetailDialog content={portfolio} />
    </PortfolioProvider>
  );
}
