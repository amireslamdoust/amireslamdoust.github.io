export interface ExperienceEntry {
  readonly id: string;
  readonly title: string;
  readonly employer: string;
  readonly startLabel: string;
  readonly endLabel: string;
  readonly location: string;
  readonly blurb?: string;
  readonly bullets: readonly string[];
  readonly current?: boolean;
}

export interface SpeakingEntry {
  readonly title: string;
  readonly event: string;
  readonly year: number;
}

export interface OpenSourceEntry {
  readonly title: string;
  readonly dateLabel: string;
  readonly href: string;
  readonly detail: string;
}

export interface EducationEntry {
  readonly degree: string;
  readonly school: string;
  readonly years: string;
  readonly field: string;
}

export interface SkillGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly string[];
}

export interface Highlight {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
}

export interface CertificationEntry {
  readonly issuer: string;
  readonly name: string;
  readonly dateLabel: string;
  readonly credentialId: string;
}

export interface SelectedProject {
  readonly id: string;
  readonly title: string;
  readonly stackLine: string;
  readonly bullets: readonly string[];
  readonly caseStudySlug: string;
}
