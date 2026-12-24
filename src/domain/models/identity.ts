export interface ContactLinks {
  readonly email: string;
  readonly linkedIn: string;
  readonly github: string;
  readonly website: string;
}

export interface PersonIdentity {
  readonly fullName: string;
  readonly monogram: string;
  readonly roleLine: string;
  readonly location: string;
  readonly experienceYearsLabel: string;
  readonly contact: ContactLinks;
}

export const AMIR_IDENTITY = {
  fullName: 'Amir Eslamdoust',
  monogram: 'AE',
  roleLine: 'Tech Lead · Software Engineer · TypeScript, React, Node.js, AWS',
  location: 'Berlin, Germany',
  experienceYearsLabel: '~12 years',
  contact: {
    email: 'amireslamdoust@gmail.com',
    linkedIn: 'https://linkedin.com/in/amireslamdoust',
    github: 'https://github.com/amireslamdoust',
    website: 'https://amireslamdoust.github.io',
  },
} as const satisfies PersonIdentity;
