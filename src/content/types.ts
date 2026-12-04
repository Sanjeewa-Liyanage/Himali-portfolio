// Typed shape of all personal content shown by the Deep-Sea Archive.
// Scene and UI code read only these types; edit content in ./portfolio.ts (and data/portfolio.json).

/** A value that has not been supplied yet. Rendered as an explicit placeholder, never invented. */
export type Maybe<T> = T | null;

export interface ProfileContent {
  name: string;
  title: string;
  location: Maybe<string>;
  tagline: string;
  about: Maybe<string>;
  /** Path under /public, e.g. "/sanjeewa_pro.png". */
  photo: Maybe<string>;
  education: EducationEntry[];
}

export interface EducationEntry {
  id: string;
  institution: string;
  qualification: string;
  dates: string;
}

/** Presentation category for a capsule exhibit. Not a claim about the project type. */
export type ExhibitKind = 'phone' | 'console' | 'architecture';

export interface ProjectScreenshot {
  /** Path under /public or an absolute URL. */
  src: string;
  alt: string;
}

export interface ProjectContent {
  id: string;
  title: string;
  summary: Maybe<string>;
  purpose: Maybe<string>;
  role: Maybe<string>;
  architecture: Maybe<string>;
  technologies: string[];
  status: Maybe<string>;
  screenshots: ProjectScreenshot[];
  demoUrl: Maybe<string>;
  sourceUrl: Maybe<string>;
}

export interface CapsuleSlot {
  /** Archive identifier shown as a small equipment label, e.g. "AC-01". */
  code: string;
  exhibit: ExhibitKind;
  /** Short label for the exhibit form, shown in small type. */
  exhibitLabel: string;
  /** Project shown in this capsule, or null for an empty placeholder slot. */
  project: Maybe<ProjectContent>;
}

export interface ExperienceEntry {
  id: string;
  code: string;
  role: string;
  organisation: string;
  dates: string;
  responsibilities: string[];
}

export interface SkillGroup {
  id: string;
  label: string;
  skills: string[];
}

export interface ContactContent {
  email: Maybe<string>;
  github: Maybe<string>;
  linkedin: Maybe<string>;
  /** Path to a real CV file under /public. Leave null until the file exists. */
  cvUrl: Maybe<string>;
}

export interface PortfolioContent {
  profile: ProfileContent;
  capsules: [CapsuleSlot, CapsuleSlot, CapsuleSlot];
  /** Projects that exist in the archive but are not on display in a capsule. */
  otherProjects: ProjectContent[];
  experience: ExperienceEntry[];
  skillGroups: SkillGroup[];
  contact: ContactContent;
}
