'use client';

// Content blocks shared by the detail dialog and the text/list view.

/* eslint-disable @next/next/no-img-element -- supplied screenshots may be external URLs of unknown size */

import type { ReactNode } from 'react';
import type { ContactContent, ExperienceEntry, ProfileContent, ProjectContent, SkillGroup } from '@/content/types';
import { PLACEHOLDER } from '@/content/portfolio';

type Level = 2 | 3 | 4;

function H({ level, children, id, className }: { level: Level; children: ReactNode; id?: string; className?: string }) {
  const Tag = `h${level}` as 'h2' | 'h3' | 'h4';
  return (
    <Tag id={id} className={className}>
      {children}
    </Tag>
  );
}

const sub = (level: Level) => Math.min(level + 1, 4) as Level;

function Placeholder({ children }: { children: ReactNode }) {
  return (
    <p className="placeholder">
      <span className="mono">TO ADD</span> {children}
    </p>
  );
}

export function ProjectDetails({ project, level }: { project: ProjectContent | null; level: Level }) {
  const h = sub(level);
  if (!project) {
    return <Placeholder>{PLACEHOLDER.details}</Placeholder>;
  }
  return (
    <div className="detail">
      {project.summary ? <p className="detail__lede">{project.summary}</p> : <Placeholder>{PLACEHOLDER.details}</Placeholder>}

      <H level={h}>Problem or purpose</H>
      {project.purpose ? <p>{project.purpose}</p> : <Placeholder>{PLACEHOLDER.purpose}</Placeholder>}

      <H level={h}>My role and contribution</H>
      {project.role ? <p>{project.role}</p> : <Placeholder>{PLACEHOLDER.role}</Placeholder>}

      {project.architecture && (
        <>
          <H level={h}>Architecture</H>
          <p>{project.architecture}</p>
        </>
      )}

      <H level={h}>Technologies</H>
      {project.technologies.length > 0 ? (
        <ul className="chips">
          {project.technologies.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <Placeholder>Technologies to be added</Placeholder>
      )}

      <H level={h}>Screenshots</H>
      {project.screenshots.length > 0 ? (
        <div className="shots">
          {project.screenshots.map((s) => (
            <img key={s.src} src={s.src} alt={s.alt} loading="lazy" decoding="async" />
          ))}
        </div>
      ) : (
        <div className="shot-placeholder" role="img" aria-label={PLACEHOLDER.screenshot}>
          <span className="mono">{PLACEHOLDER.screenshot}</span>
        </div>
      )}

      {(project.demoUrl || project.sourceUrl) && (
        <p className="links">
          {project.demoUrl && (
            <a className="btn btn--primary" href={project.demoUrl} target="_blank" rel="noreferrer noopener">
              Live demo<span className="sr-only"> of {project.title} (opens in a new tab)</span>
            </a>
          )}
          {project.sourceUrl && (
            <a className="btn" href={project.sourceUrl} target="_blank" rel="noreferrer noopener">
              Source code<span className="sr-only"> of {project.title} (opens in a new tab)</span>
            </a>
          )}
        </p>
      )}
    </div>
  );
}

export function ExperienceTimeline({
  entries,
  level,
  activeId,
}: {
  entries: ExperienceEntry[];
  level: Level;
  activeId?: string | null;
}) {
  if (entries.length === 0) return <Placeholder>Volunteer experience to be added</Placeholder>;
  return (
    <ol className="timeline">
      {entries.map((e) => (
        <li key={e.id} className="timeline__item" data-active={e.id === activeId ? 'true' : undefined} id={`log-${e.id}`}>
          <p className="mono timeline__meta">
            {e.code} · <time>{e.dates}</time>
          </p>
          <H level={level}>{e.role}</H>
          <p className="timeline__org">{e.organisation}</p>
          {e.responsibilities.length > 0 ? (
            <ul className="bullets">
              {e.responsibilities.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          ) : (
            <Placeholder>Responsibilities to be added</Placeholder>
          )}
        </li>
      ))}
    </ol>
  );
}

export function SkillsList({ groups, level, activeId }: { groups: SkillGroup[]; level: Level; activeId?: string | null }) {
  if (groups.length === 0) return <Placeholder>Skills to be added</Placeholder>;
  return (
    <div className="skills">
      {groups.map((g) => (
        <section key={g.id} className="skills__group" data-active={g.id === activeId ? 'true' : undefined} id={`skills-${g.id}`}>
          <H level={level}>{g.label}</H>
          <ul className="chips">
            {g.skills.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function ContactLinks({ contact }: { contact: ContactContent }) {
  const items: { label: string; href: string; text: string; external: boolean }[] = [];
  if (contact.email) items.push({ label: 'Email', href: `mailto:${contact.email}`, text: contact.email, external: false });
  if (contact.github) items.push({ label: 'GitHub', href: contact.github, text: contact.github.replace(/^https?:\/\/(www\.)?/, ''), external: true });
  if (contact.linkedin)
    items.push({ label: 'LinkedIn', href: contact.linkedin, text: contact.linkedin.replace(/^https?:\/\/([a-z]{2}\.|www\.)?/, ''), external: true });
  if (contact.cvUrl) items.push({ label: 'CV', href: contact.cvUrl, text: 'Download CV', external: false });

  if (items.length === 0) return <Placeholder>{PLACEHOLDER.contact}</Placeholder>;
  return (
    <ul className="contact">
      {items.map((i) => (
        <li key={i.label}>
          <span className="mono contact__label">{i.label}</span>
          <a href={i.href} {...(i.external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}>
            {i.text}
            {i.external && <span className="sr-only"> (opens in a new tab)</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function AboutDetails({ profile, level }: { profile: ProfileContent; level: Level }) {
  return (
    <div className="detail about">
      {profile.photo && (
        <img className="about__photo" src={profile.photo} alt={`Portrait of ${profile.name}`} width={200} height={200} loading="lazy" />
      )}
      <p className="detail__lede">
        {profile.title}
        {profile.location ? ` · ${profile.location}` : ''}
      </p>
      {profile.about ? <p>{profile.about}</p> : <Placeholder>About text to be added</Placeholder>}
      {profile.education.length > 0 && (
        <>
          <H level={level}>Education</H>
          <ul className="edu">
            {profile.education.map((e) => (
              <li key={e.id}>
                <span>{e.qualification}</span>
                <span className="edu__inst">{e.institution}</span>
                <span className="mono edu__dates">{e.dates}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
