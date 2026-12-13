// Personal content for the Deep-Sea Archive.
//
// Source of truth for profile, projects, experience and skills is data/portfolio.json,
// or the copy saved through the hidden admin overlay (Ctrl+Shift+A), which the page loads
// on each request (see lib/storage.ts). buildPortfolio() maps that data into typed content and holds the archive-specific choices:
//   - which three projects sit in the capsules, and their exhibit form
//   - the experience order
//   - contact destinations, including the optional CV file
//
// Anything not supplied stays null and is shown as a clearly marked placeholder.

import bundled from '../../data/portfolio.json';
import type {
  CapsuleSlot,
  ContactContent,
  ExperienceEntry,
  PortfolioContent,
  ProjectContent,
  SkillGroup,
} from './types';

// ---------------------------------------------------------------------------
// Edit here: capsule assignments. Use a project id from data/portfolio.json,
// or null to leave a capsule as an empty placeholder slot.
// The exhibit form is a presentation category only.
// ---------------------------------------------------------------------------
const CAPSULE_ASSIGNMENTS: { code: string; exhibit: CapsuleSlot['exhibit']; exhibitLabel: string; projectId: string | null }[] = [
  { code: 'AC-01', exhibit: 'console', exhibitLabel: 'Web platform exhibit', projectId: 'p1784614258160' },
  { code: 'AC-02', exhibit: 'architecture', exhibitLabel: 'System architecture exhibit', projectId: 'p1784617379093' },
  { code: 'AC-03', exhibit: 'phone', exhibitLabel: 'Research exhibit', projectId: 'p_research_1' },
];

// Edit here: volunteer experience order, most recent first. Ids from data/portfolio.json
// ("experience" array). Entries not listed are appended in file order.
const EXPERIENCE_ORDER = ['v-foss-uwu-2026', 'v-wif-uwu-2025'];

// Edit here: CV. Put the file in /public (for example /public/cv.pdf) and set the path.
const CV_URL: string | null = null;

const TAGLINE = 'Explore my work below the surface.';

// Display names for skill categories found in data/portfolio.json.
const SKILL_GROUP_LABELS: Record<string, string> = {
  Frontend: 'Frontend',
  Backend: 'Backend',
  Languages: 'Languages',
  Database: 'Databases',
  BackendService: 'Backend services',
  DevOps: 'Cloud & DevOps',
  Other: 'Tools & platforms',
};
const SKILL_GROUP_ORDER = ['Frontend', 'Backend', 'Languages', 'Database', 'BackendService', 'DevOps', 'Other'];

// ---------------------------------------------------------------------------

interface RawProject {
  id: string;
  title: string;
  description?: string;
  architecture?: string;
  techStack?: string[];
  githubUrl?: string;
  demoUrl?: string;
  status?: string;
  role?: string;
  purpose?: string;
  screenshots?: { src: string; alt: string }[];
}

interface RawExperience {
  id: string;
  timestamp?: string;
  organization?: string;
  role?: string;
  breakdown?: string[];
}

interface RawSkill {
  id: string;
  name: string;
  category?: string;
}

function text(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Only http(s) and mailto destinations count as real links. */
function url(value: unknown): string | null {
  const v = text(value);
  if (!v) return null;
  return /^(https?:\/\/|mailto:)/i.test(v) ? v : null;
}

function toProject(p: RawProject): ProjectContent {
  return {
    id: p.id,
    title: text(p.title) ?? 'Untitled project',
    summary: text(p.description),
    purpose: text(p.purpose),
    role: text(p.role),
    architecture: text(p.architecture),
    technologies: (p.techStack ?? []).map((t) => t.trim()).filter(Boolean),
    status: text(p.status),
    screenshots: (p.screenshots ?? []).filter((s) => text(s.src)),
    demoUrl: url(p.demoUrl),
    sourceUrl: url(p.githubUrl),
  };
}

/** Raw shape of data/portfolio.json (and of the copy saved from the control panel). */
export type RawPortfolio = typeof bundled & { profile: { photo?: string } };

/** The bundled data, used until something is saved from the control panel. */
export const bundledData = bundled as RawPortfolio;

/** Maps raw portfolio data into the typed content the archive renders. */
export function buildPortfolio(raw: RawPortfolio): PortfolioContent {
  const allProjects = (raw.projects as RawProject[]).map(toProject);
  const projectById = new Map(allProjects.map((p) => [p.id, p]));

  // Preserve explicit capsule choices, but do not let a stale JSON id create an
  // empty capsule while a real project is hidden in the secondary list.
  const assignedProjectIds = new Set<string>();
  const configuredCapsuleProjects = CAPSULE_ASSIGNMENTS.map((slot) => {
    if (!slot.projectId || assignedProjectIds.has(slot.projectId)) return null;
    const project = projectById.get(slot.projectId) ?? null;
    if (project) assignedProjectIds.add(project.id);
    return project;
  });
  const fallbackProjects = allProjects.filter((project) => !assignedProjectIds.has(project.id));

  const capsules = CAPSULE_ASSIGNMENTS.map((slot) => ({
    code: slot.code,
    exhibit: slot.exhibit,
    exhibitLabel: slot.exhibitLabel,
    project: configuredCapsuleProjects.shift() ?? fallbackProjects.shift() ?? null,
  })) as PortfolioContent['capsules'];

  const capsuleIds = new Set(capsules.map((c) => c.project?.id).filter(Boolean));
  const otherProjects = allProjects.filter((p) => !capsuleIds.has(p.id));

  const rawExperience = raw.experience as RawExperience[];
  const orderedExperience = [
    ...EXPERIENCE_ORDER.map((id) => rawExperience.find((e) => e.id === id)).filter((e): e is RawExperience => Boolean(e)),
    ...rawExperience.filter((e) => !EXPERIENCE_ORDER.includes(e.id)),
  ];
  const experience: ExperienceEntry[] = orderedExperience.map((e, i) => ({
    id: e.id,
    code: `LOG-${String(i + 1).padStart(2, '0')}`,
    role: text(e.role) ?? 'Role to be added',
    organisation: text(e.organization) ?? 'Organisation to be added',
    dates: text(e.timestamp) ?? 'Dates to be added',
    responsibilities: (e.breakdown ?? []).map((b) => b.trim()).filter(Boolean),
  }));

  const skillMap = new Map<string, string[]>();
  for (const s of raw.skills as RawSkill[]) {
    const category = s.category ?? 'Other';
    const name = text(s.name);
    if (!name) continue;
    const list = skillMap.get(category) ?? [];
    // The same tool can appear under two categories; keep its first occurrence only.
    const seen = [...skillMap.values()].some((l) => l.some((n) => n.toLowerCase() === name.toLowerCase()));
    if (!seen) list.push(name);
    skillMap.set(category, list);
  }
  const skillGroups: SkillGroup[] = [
    ...SKILL_GROUP_ORDER.filter((c) => skillMap.has(c)),
    ...[...skillMap.keys()].filter((c) => !SKILL_GROUP_ORDER.includes(c)),
  ]
    .map((c) => ({ id: c.toLowerCase(), label: SKILL_GROUP_LABELS[c] ?? c, skills: skillMap.get(c) ?? [] }))
    .filter((g) => g.skills.length > 0);

  const email = text(raw.profile.email);
  const contact: ContactContent = {
    email,
    github: url(raw.profile.github),
    linkedin: url(raw.profile.linkedin),
    cvUrl: CV_URL,
  };

  return {
    profile: {
      name: text(raw.profile.name) ?? 'Himali Thennakoon',
      title: text(raw.profile.title) ?? 'Title to be added',
      location: text(raw.profile.location),
      tagline: TAGLINE,
      about: text(raw.profile.about),
      // Uploaded through the control panel; falls back to the bundled portrait.
      photo: text(raw.profile.photo) ?? '/himali.jpeg',
      education: (raw.profile.education ?? []).map((e) => ({
        id: e.id,
        institution: e.institution.trim(),
        qualification: e.areaOfStudy.trim(),
        dates: e.year.trim(),
      })),
    },
    capsules,
    otherProjects,
    experience,
    skillGroups,
    contact,
  };
}

/** Placeholder copy, kept in one place so it is easy to find and replace. */
export const PLACEHOLDER = {
  details: 'Project details to be added',
  screenshot: 'Screenshot to be added',
  role: 'Role and contribution to be added',
  purpose: 'Problem or purpose to be added',
  contact: 'Contact details to be added',
  emptyCapsule: 'Project to be added',
} as const;
