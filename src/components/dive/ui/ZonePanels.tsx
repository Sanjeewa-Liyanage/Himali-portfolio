'use client';

// HTML companions for each route area: names, short context and keyboard-accessible
// alternatives to selecting objects in the 3D scene.

import type { ReactNode } from 'react';
import type { PortfolioContent } from '@/content/types';
import { PLACEHOLDER } from '@/content/portfolio';
import { beginDive, goToZone, openTarget, setHighlight } from '../journey/actions';
import { targetKey, useDive, type Target } from '../journey/store';
import { ZONES } from '../journey/zones';

function ObjectButton({ target, children, meta }: { target: Target; children: ReactNode; meta?: ReactNode }) {
  const key = targetKey(target)!;
  const visited = useDive((s) => s.visited.includes(key));
  return (
    <button
      type="button"
      className="object-btn"
      data-target={key}
      onClick={(e) => openTarget(target, e.currentTarget)}
      onFocus={() => setHighlight(key)}
      onBlur={() => setHighlight(null)}
      onMouseEnter={() => setHighlight(key)}
      onMouseLeave={() => setHighlight(null)}
    >
      <span className="object-btn__title">{children}</span>
      {meta && <span className="object-btn__meta">{meta}</span>}
      {visited && (
        <span className="object-btn__visited">
          <i aria-hidden="true" /> Visited
        </span>
      )}
    </button>
  );
}

export function IntroPanel({ content }: { content: PortfolioContent }) {
  const visible = useDive((s) => s.zone === 0);
  const { profile } = content;
  return (
    <section className="intro" data-visible={visible ? 'true' : 'false'} aria-labelledby="intro-name" inert={!visible}>
      <p className="mono eyebrow">ST-00 · Surface Station</p>
      <h1 id="intro-name" className="intro__name">
        {profile.name}
      </h1>
      <p className="intro__tagline">{profile.tagline}</p>
      <p className="intro__role">
        {profile.title}
        {profile.location ? ` · ${profile.location}` : ''}
      </p>
      <div className="intro__actions">
        <button type="button" className="btn btn--primary" onClick={beginDive}>
          Begin the dive
        </button>
        <button type="button" className="btn" onClick={() => goToZone(1)}>
          View projects
        </button>
      </div>
      <button
        type="button"
        className="link-btn"
        data-target="about"
        onClick={(e) => openTarget({ kind: 'about' }, e.currentTarget)}
        onFocus={() => setHighlight('about')}
        onBlur={() => setHighlight(null)}
      >
        Read the station log: about me
      </button>
      <p className="intro__hint">Scroll or swipe to descend. Use the menu to jump to any section.</p>
    </section>
  );
}

export function ZoneCard({ content }: { content: PortfolioContent }) {
  const zone = useDive((s) => s.zone);
  const exploring = useDive((s) => s.mode === 'exploring');
  if (zone === 0) return null;
  const z = ZONES[zone];

  let body: ReactNode = null;
  if (zone === 1) {
    body = (
      <>
        <p className="card__lede">Three sealed capsules. Select one to bring its exhibit into the light.</p>
        <ul className="object-list">
          {content.capsules.map((c, i) => (
            <li key={c.code}>
              <ObjectButton target={{ kind: 'capsule', index: i }} meta={`${c.code} · ${c.exhibitLabel}`}>
                {c.project?.title ?? PLACEHOLDER.emptyCapsule}
              </ObjectButton>
            </li>
          ))}
        </ul>
        {content.otherProjects.length > 0 && (
          <details className="card__more" open>
            <summary>More archive records ({content.otherProjects.length})</summary>
            <ul className="object-list object-list--compact">
              {content.otherProjects.map((p) => (
                <li key={p.id}>
                  <ObjectButton target={{ kind: 'record', id: p.id }}>{p.title}</ObjectButton>
                </li>
              ))}
            </ul>
          </details>
        )}
      </>
    );
  } else if (zone === 2) {
    body = (
      <>
        <p className="card__lede">Recorders along the slope hold my volunteer roles. Open any log for the full timeline.</p>
        <ul className="object-list">
          {content.experience.map((e, i) => (
            <li key={e.id}>
              <ObjectButton target={{ kind: 'log', index: i }} meta={`${e.code} · ${e.dates}`}>
                {e.role} · {e.organisation}
              </ObjectButton>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (zone === 3) {
    body = (
      <>
        <p className="card__lede">The equipment station groups the tools I work with. Select a group to light its module.</p>
        <ul className="skill-summary">
          {content.skillGroups.map((g) => (
            <li key={g.id}>
              <ObjectButton target={{ kind: 'skills', groupId: g.id }}>{g.label}</ObjectButton>
              <p className="skill-summary__list">{g.skills.join(', ')}</p>
            </li>
          ))}
        </ul>
      </>
    );
  } else if (zone === 4) {
    body = (
      <>
        <p className="card__lede">The end of the route. The beacon opens a line to the surface.</p>
        <button
          type="button"
          className="btn btn--primary"
          data-target="contact"
          onClick={(e) => openTarget({ kind: 'contact' }, e.currentTarget)}
          onFocus={() => setHighlight('contact')}
          onBlur={() => setHighlight(null)}
        >
          Establish connection
        </button>
      </>
    );
  }

  return (
    <section className="card" aria-labelledby="zone-card-title" data-dim={exploring ? undefined : 'true'} key={zone}>
      <p className="mono eyebrow">
        {z.code} · {z.nav}
      </p>
      <h2 id="zone-card-title" className="card__title">
        {z.name}
      </h2>
      <div className="card__body">{body}</div>
    </section>
  );
}
