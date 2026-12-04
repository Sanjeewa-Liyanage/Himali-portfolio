'use client';

// Accessible text/list view built from the same content configuration.
// Always present in the HTML; shown on request, when WebGL is unavailable, or without JS.

import type { PortfolioContent } from '@/content/types';
import { PLACEHOLDER } from '@/content/portfolio';
import { setTextView } from '../journey/actions';
import { useDive } from '../journey/store';
import { AboutDetails, ContactLinks, ExperienceTimeline, ProjectDetails, SkillsList } from './Content';

export function TextView({ content }: { content: PortfolioContent }) {
  const textView = useDive((s) => s.textView);
  const forced = useDive((s) => s.renderer === 'unsupported' || s.renderer === 'error');
  const reason = useDive((s) =>
    s.renderer === 'unsupported'
      ? 'This browser cannot display the 3D dive (WebGL is unavailable), so the archive is shown as text.'
      : s.renderer === 'error'
        ? `The 3D dive could not be displayed${s.rendererError ? ` (${s.rendererError})` : ''}. The archive is shown as text.`
        : null,
  );
  const projects = [
    ...content.capsules.map((c) => ({ key: c.code, label: `${c.code} · ${c.exhibitLabel}`, project: c.project })),
    ...content.otherProjects.map((p) => ({ key: p.id, label: 'Archive record', project: p })),
  ];

  return (
    <main className="textview" id="text-view" hidden={!textView}>
      <div className="textview__inner">
        <header className="textview__head">
          <p className="mono eyebrow">The Deep-Sea Archive · Text view</p>
          <h1 id="text-view-heading" tabIndex={-1}>
            {content.profile.name}
          </h1>
          <p className="intro__tagline">{content.profile.tagline}</p>
          {reason && (
            <p className="notice" role="status">
              {reason}
            </p>
          )}
          {!forced && (
            <button type="button" className="btn" onClick={() => setTextView(false)}>
              Return to the 3D dive
            </button>
          )}
        </header>

        <section id="text-about" tabIndex={-1} aria-labelledby="t-about">
          <h2 id="t-about">About</h2>
          <AboutDetails profile={content.profile} level={3} />
        </section>

        <section id="text-projects" tabIndex={-1} aria-labelledby="t-projects">
          <h2 id="t-projects">Projects</h2>
          {projects.map(({ key, label, project }) => (
            <article key={key} className="textview__project">
              <p className="mono eyebrow">{label}</p>
              <h3>{project?.title ?? PLACEHOLDER.emptyCapsule}</h3>
              <ProjectDetails project={project} level={3} />
            </article>
          ))}
        </section>

        <section id="text-experience" tabIndex={-1} aria-labelledby="t-experience">
          <h2 id="t-experience">Volunteer experience</h2>
          <ExperienceTimeline entries={content.experience} level={3} />
        </section>

        <section id="text-skills" tabIndex={-1} aria-labelledby="t-skills">
          <h2 id="t-skills">Skills</h2>
          <SkillsList groups={content.skillGroups} level={3} />
        </section>

        <section id="text-contact" tabIndex={-1} aria-labelledby="t-contact">
          <h2 id="t-contact">Contact</h2>
          <ContactLinks contact={content.contact} />
        </section>
      </div>
    </main>
  );
}
