'use client';

// Modal detail panel. Uses the native <dialog> so the page behind is inert, Escape closes
// it and focus is contained. The panel body scrolls independently of the route.

import { useEffect, useRef } from 'react';
import type { PortfolioContent } from '@/content/types';
import { PLACEHOLDER } from '@/content/portfolio';
import { closeTarget } from '../journey/actions';
import { useDive, type Target } from '../journey/store';
import { AboutDetails, ContactLinks, ExperienceTimeline, ProjectDetails, SkillsList } from './Content';

function describe(target: Target, content: PortfolioContent) {
  switch (target.kind) {
    case 'about':
      return { code: 'ST-00 · Station log', title: content.profile.name };
    case 'capsule': {
      const c = content.capsules[target.index];
      return { code: `${c.code} · ${c.exhibitLabel}`, title: c.project?.title ?? PLACEHOLDER.emptyCapsule };
    }
    case 'record': {
      const p = content.otherProjects.find((x) => x.id === target.id);
      return { code: 'AC · Archive record', title: p?.title ?? PLACEHOLDER.emptyCapsule };
    }
    case 'log':
      return { code: 'LOG · Volunteering', title: 'Volunteer log' };
    case 'skills':
      return { code: 'EX-04 · Equipment station', title: 'Skills and tools' };
    case 'contact':
      return { code: 'CB-05 · Connection established', title: 'Contact' };
  }
}

function Body({ target, content }: { target: Target; content: PortfolioContent }) {
  switch (target.kind) {
    case 'about':
      return <AboutDetails profile={content.profile} level={3} />;
    case 'capsule':
      return <ProjectDetails project={content.capsules[target.index]?.project ?? null} level={2} />;
    case 'record':
      return <ProjectDetails project={content.otherProjects.find((p) => p.id === target.id) ?? null} level={2} />;
    case 'log':
      return <ExperienceTimeline entries={content.experience} level={3} activeId={content.experience[target.index]?.id} />;
    case 'skills':
      return <SkillsList groups={content.skillGroups} level={3} activeId={target.groupId} />;
    case 'contact':
      return (
        <>
          <p className="detail__lede">The beacon is transmitting. Choose a channel:</p>
          <ContactLinks contact={content.contact} />
        </>
      );
  }
}

export function DetailDialog({ content }: { content: PortfolioContent }) {
  const ref = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const mode = useDive((s) => s.mode);
  const target = useDive((s) => s.target);
  const open = mode === 'reading' && target !== null;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      if (bodyRef.current) bodyRef.current.scrollTop = 0;
      d.querySelector<HTMLElement>('[data-dialog-title]')?.focus();
      const active = d.querySelector<HTMLElement>('[data-active="true"]');
      active?.scrollIntoView({ block: 'start' });
    } else if (!open && d.open) {
      d.close();
    }
  }, [open, target]);

  const info = target ? describe(target, content) : null;

  return (
    <dialog
      ref={ref}
      className="panel"
      aria-labelledby="panel-title"
      onCancel={(e) => {
        e.preventDefault();
        closeTarget();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTarget();
      }}
    >
      {info && target && (
        <div className="panel__inner">
          <header className="panel__head">
            <p className="mono eyebrow">{info.code}</p>
            <h2 id="panel-title" className="panel__title" tabIndex={-1} data-dialog-title>
              {info.title}
            </h2>
            <button type="button" className="panel__close" onClick={() => closeTarget()}>
              Close<span className="sr-only"> panel and return to the route</span>
              <span aria-hidden="true" className="mono"> ESC</span>
            </button>
          </header>
          <div className="panel__body" ref={bodyRef}>
            <Body target={target} content={content} />
          </div>
        </div>
      )}
    </dialog>
  );
}
