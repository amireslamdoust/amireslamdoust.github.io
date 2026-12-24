import type { CaseStudyDetail } from '@domain/models/case-study';
import type {
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  Highlight,
  OpenSourceEntry,
  SelectedProject,
  SkillGroup,
  SpeakingEntry,
} from '@domain/models/experience';
import { AMIR_IDENTITY } from '@domain/models/identity';

export const META_DESCRIPTION =
  'Hands-on Tech Lead and Software Engineer in Berlin. TypeScript, React, Node.js, and AWS. Senior Frontend Engineer (Frontend Tech Lead) at Kollex.';

export const KOLLEX_TITLE_LINE =
  'Kollex GmbH: Senior Frontend Engineer (Frontend Tech Lead) across Web Shop, Merchant Center, and Backoffice.';

export const ABOUT_PARAGRAPHS = [
  `I am a hands-on Tech Lead and Software Engineer. I lead people, set technical direction, and ship production systems across web, backend, and mobile, with ~12 years of engineering experience.`,
  `At Kollex I lead frontend engineering across three B2B products and ~5 teams: assigning and prioritising work, holding 1:1s, onboarding and training engineers, mentoring, and interviewing frontend hires. I own frontend architecture decisions and stay hands-on as the platform scaled from 500 to 5,000+ active customers.`,
  `Beyond frontend, I architect multi-service Node.js/NestJS backends on AWS, build React Native apps, and ship latency-bounded production LLM features. I spoke at Code Europe 2026 on micro frontends.`,
] as const;

export const POSITIONING =
  'Hands-on Tech Lead across web, backend, and mobile. Leading frontend at Kollex across three B2B products and ~5 teams.';

export const CV_SUMMARY =
  'Hands-on Tech Lead and Software Engineer who leads people, sets technical direction, and ships production systems across web, backend, and mobile, with ~12 years of engineering experience. Currently leading frontend engineering at Kollex across three B2B products and ~5 teams (work assignment, 1:1s, onboarding, hiring, and architecture), with prior Team Lead experience managing 5–8 engineers. Beyond frontend, I architect multi-service Node.js/NestJS backends on AWS, build React Native apps, and ship latency-bounded production LLM features.';

export const HIGHLIGHTS: readonly Highlight[] = [
  {
    id: 'leadership',
    label: 'Leadership',
    detail:
      'Assigning and prioritising work, 1:1s, onboarding and training engineers, mentoring, and interviewing frontend hires.',
  },
  {
    id: 'architecture',
    label: 'Architecture',
    detail:
      'Frontend architecture decisions across ~5 teams: 60% shorter integration time and 25% higher delivery velocity.',
  },
  {
    id: 'checkout',
    label: 'Checkout',
    detail:
      'Multi-provider D2B checkout (Arvato/PayPal, Mollie) with merchant-specific payment rules, redirect/polling, and failed-payment recovery.',
  },
  {
    id: 'platform',
    label: 'Platform',
    detail:
      'REST with OpenAPI contracts, Module Federation, Storybook design-system components, and WCAG standards across 6 web applications.',
  },
  {
    id: 'releases',
    label: 'Releases',
    detail:
      'Node 24 upgrade, same-day security hotfix across 3 apps, Datadog RUM & Logs, and 90%+ unit test coverage with Cypress E2E.',
  },
];

export const CASE_STUDIES: readonly CaseStudyDetail[] = [
  {
    slug: 'shared-frontend-platform',
    order: 1,
    cardTitle: 'Frontend leadership and the shared platform',
    title: 'Leading frontend delivery across the Kollex platform',
    pageTitle: 'Kollex frontend platform — Amir Eslamdoust',
    context:
      'Kollex GmbH · Senior Frontend Engineer (Frontend Tech Lead) · 04/2021–Present',
    tags: [
      'Leadership',
      'TypeScript',
      'React',
      'OpenAPI',
      'Payments',
      'Design systems',
    ],
    outcomeLine:
      'Day-to-day frontend leadership, architecture across ~5 teams, and the shared platform behind 6 web applications.',
    summary:
      'I am Senior Frontend Engineer (Frontend Tech Lead) at Kollex GmbH. I lead day-to-day frontend engineering across Web Shop, Merchant Center, and Backoffice, and I own frontend architecture decisions across ~5 engineering teams while staying hands-on.',
    problem:
      'Three B2B products had to keep shipping as the platform grew from 500 to 5,000+ active customers. Teams needed clear work assignment, shared UI, stable API contracts, and a D2B checkout that can change payment method per merchant.',
    constraints:
      'This was not a greenfield rewrite. Teams had to keep delivering while contracts, checkout, and shared packages changed. Payment rules differ by merchant. Module Federation was introduced, then later consolidated back into the main apps to remove an extra deployable.',
    approach:
      'I assign and prioritise work, hold 1:1s, onboard and train engineers, mentor, and interview frontend hires. I moved the API layer from GraphQL back to REST with OpenAPI contracts and introduced Module Federation micro frontends, then folded them back into the main apps. I built the multi-provider D2B checkout (Arvato/PayPal, Mollie) with merchant-specific payment rules, redirect/polling flows, failed-payment recovery, shipping, mandatory VAT, and credit balances. Shared work across 6 main web applications includes Storybook design-system components, an analytics SDK, and WCAG accessibility standards. I replaced LogRocket with Datadog RUM & Logs and authored a stack-trace parser fix merged into Datadog browser-sdk (PR #5366). I own web releases, including the Node 24 upgrade and a same-day security hotfix across 3 apps.',
    outcome:
      'Cross-team integration became 60% shorter, and delivery velocity rose by 25%. TypeScript any in Merchant Center fell from 155 to 6. Unit test coverage is 90%+, Cypress covers E2E, and support tickets fell by 30% through root-cause fixes.',
    tech: [
      'React',
      'TypeScript',
      'Node.js',
      'Storybook',
      'Module Federation',
      'OpenAPI',
      'REST',
      'Arvato/PayPal',
      'Mollie',
      'Jest',
      'Cypress',
      'Datadog',
      'WCAG',
    ],
    diagramId: 'platform',
  },
  {
    slug: 'real-time-platform',
    order: 2,
    cardTitle: 'Real-Time Social & Location Platform',
    title: 'A 4-service NestJS platform for real-time social and location',
    pageTitle: 'Real-Time Social & Location Platform — Amir Eslamdoust',
    context: 'Backend, Mobile & AI · NestJS · Socket.IO · AWS · MongoDB · Expo · Gemini',
    tags: ['NestJS', 'Socket.IO', 'AWS', 'Expo', 'MongoDB', 'Gemini'],
    outcomeLine:
      'OpenAPI 3.1 services, a Socket.IO gateway decoupled through SQS, a React Native app, and a latency-bounded LLM pipeline.',
    summary:
      'This work covers backend, mobile, and AI for a real-time social and location platform. The backend is a 4-service NestJS monorepo. The mobile client is React Native with Expo Router. Venue ranking stays deterministic; Gemini writes only short copy.',
    problem:
      'Live location, chat, and venue suggestions need a clear split between HTTP APIs, a real-time gateway, background workers, and model calls. Mixing those paths would make latency and failure handling harder to reason about.',
    constraints:
      'The LLM path is latency-bounded to 5 seconds or less. Model output is limited to title and description copy. If Gemini is slow or unavailable, a deterministic template must still produce usable text. GDPR wipe work runs on a schedule, separate from request handling.',
    approach:
      'I architected a 4-service NestJS monorepo (api, ws, workers, ai) with an OpenAPI 3.1 contract on AWS (Cognito, SQS, SNS, S3, Rekognition, Lambda). The Socket.IO real-time gateway is decoupled from HTTP via SQS, and scheduled workers handle GDPR wipes. The React Native (Expo Router) app covers Apple/Google Sign-In, push notifications, maps and location, real-time chat, TanStack Query, Sentry/PostHog, and Maestro E2E tests. For venue suggestions, deterministic logic ranks live Google Places results. An isolated Gemini service writes only title and description copy, with a deterministic template fallback.',
    outcome:
      'HTTP, real-time traffic, background jobs, and model calls stay in separate services. The mobile app talks to a documented API. Venue ranking does not depend on the model, and copy still renders when Gemini does not return in time.',
    tech: [
      'NestJS',
      'OpenAPI 3.1',
      'Socket.IO',
      'AWS',
      'Cognito',
      'SQS',
      'SNS',
      'S3',
      'Rekognition',
      'Lambda',
      'MongoDB',
      'React Native',
      'Expo Router',
      'TanStack Query',
      'Gemini',
      'Maestro E2E',
    ],
    diagramId: 'realtime',
  },
  {
    slug: 'ticketing-platform',
    order: 3,
    cardTitle: 'Multi-Vendor Ticketing & Commerce Platform',
    title: 'Serverless ticketing with Stripe Connect and catalog matching',
    pageTitle: 'Multi-Vendor Ticketing & Commerce Platform — Amir Eslamdoust',
    context:
      'Serverless Backend · NestJS · AWS Lambda · Stripe Connect · DynamoDB · Gemini',
    tags: ['NestJS', 'AWS Lambda', 'Stripe Connect', 'DynamoDB', 'Gemini'],
    outcomeLine:
      'Stripe Connect PaymentIntents with commission splits, PDF/QR tickets, Cognito and Google OAuth, and a validated Gemini classification pipeline.',
    summary:
      'This work is a serverless NestJS API on AWS Lambda for multi-vendor ticketing and commerce. Payments use Stripe Connect. Catalog matching uses a Gemini JSON classification pipeline with strict parser validation.',
    problem:
      'A multi-vendor checkout has to split payment between platform and vendor, issue a usable ticket, and authenticate buyers. Catalog items also need consistent tags so matching does not depend on free-form model text.',
    constraints:
      'The API runs on AWS Lambda with Node 24, so request work has to stay bounded. Payment splits must be automated. Classification output has to pass a strict parser before it is used. Tag scoring is normalized and binary so catalog matching stays predictable.',
    approach:
      'I built a serverless NestJS API on AWS Lambda (Node 24) implementing Stripe Connect PaymentIntents with automated platform/vendor commission splits, PDF/QR ticket generation, and Cognito + Google OAuth. I implemented a Gemini JSON classification pipeline with strict parser validation and normalized binary tag scoring for catalog matching. DynamoDB holds the commerce data.',
    outcome:
      'Checkout creates a Stripe Connect PaymentIntent, applies the commission split, and issues a PDF/QR ticket. Buyers authenticate with Cognito and Google OAuth. Catalog matching uses validated tags rather than raw model output.',
    tech: [
      'NestJS',
      'AWS Lambda',
      'Node 24',
      'Stripe Connect',
      'DynamoDB',
      'Cognito',
      'Google OAuth',
      'Gemini',
      'PDF/QR tickets',
    ],
    diagramId: 'ticketing',
  },
] as const;

export const EXPERIENCE: readonly ExperienceEntry[] = [
  {
    id: 'kollex',
    title: 'Senior Frontend Engineer (Frontend Tech Lead)',
    employer: 'Kollex GmbH',
    startLabel: '04/2021',
    endLabel: 'Present',
    location: 'Berlin, Germany',
    current: true,
    bullets: [
      'Lead day-to-day frontend engineering across Web Shop, Merchant Center, and Backoffice: assigning and prioritising work, holding 1:1s, onboarding and training engineers, mentoring, and interviewing frontend hires.',
      'Own frontend architecture decisions across ~5 engineering teams (60% shorter integration time, 25% higher delivery velocity) while staying hands-on as the B2B platform scaled from 500 to 5,000+ active customers.',
      'Migrated the API layer from GraphQL back to REST with OpenAPI contracts and introduced Module Federation micro frontends; later consolidated back into the main apps to remove an extra deployable.',
      'Built the multi-provider D2B checkout (Arvato/PayPal, Mollie) handling merchant-specific payment rules, redirect/polling flows, failed-payment recovery, shipping, mandatory VAT, and credit balances.',
      'Built and maintained shared design-system components in Storybook, analytics SDK, and WCAG accessibility standards across 6 main web applications; replaced LogRocket with Datadog RUM & Logs and authored a stack-trace parser fix merged into Datadog\'s browser-sdk (PR #5366, Dec 2026).',
      'Own web releases (Node 24 upgrade, same-day security hotfix across 3 apps); established 90%+ unit test coverage and Cypress E2E, cut TypeScript any in Merchant Center from 155 to 6, and reduced support tickets by 30% via root-cause fixes.',
    ],
  },
  {
    id: 'lendis',
    title: 'Full Stack Engineer',
    employer: 'Lendis GmbH',
    startLabel: '08/2019',
    endLabel: '03/2021',
    location: 'Berlin, Germany',
    bullets: [
      'Built the React frontend and contributed to the Laravel backend in a three-engineer team; delivered Salesforce CRM integrations reducing manual data entry by 50%.',
      'Led migration to a modern Gatsby/React frontend (3x performance gains, 25% lead conversion uplift) and built the Sales & Logistics Backoffice UI reducing admin workload by 40%.',
      'Implemented role-scoped Algolia search, introduced GCP alongside AWS, and partnered with product and operations to ship incremental, testable releases.',
    ],
  },
  {
    id: 'bookingkit',
    title: 'Full Stack Engineer',
    employer: 'Bookingkit GmbH',
    startLabel: '10/2018',
    endLabel: '07/2019',
    location: 'Berlin, Germany',
    bullets: [
      'Improved internal support tooling and frontend/PHP workflows, raising SLA compliance from below 70% to 100%; resolved a full payment-system outage with rapid rollback, root-cause fix, and redeploy.',
      'Implemented Italian VAT reporting and SumUp POS integration supporting 10,000+ monthly transactions with zero manual processing errors, and maintained the booking widget across legacy browsers.',
    ],
  },
  {
    id: 'parand',
    title: 'Team Lead (5–8 engineers)',
    employer: 'Parand Tech Group',
    startLabel: '05/2017',
    endLabel: '09/2018',
    location: 'Tehran, Iran',
    bullets: [
      'Led a team of 5–8 engineers with 1:1s, technical direction, and delivery ownership while modernizing a legacy MVC system to Laravel and Angular (+50% platform performance).',
      'Delivered a multilingual product across 6+ parallel projects in collaboration with distributed teams in Denmark and the UK.',
    ],
  },
  {
    id: 'laitec',
    title: 'Senior Full Stack Engineer',
    employer: 'Sharif University of Technology (LAITEC)',
    startLabel: '06/2016',
    endLabel: '04/2017',
    location: 'Tehran, Iran',
    bullets: [
      'Modernized offline university registration into a responsive web platform for 15,000+ students, cutting administrative workload by 60%.',
      'Introduced PHPUnit, phpmd, and CI/CD pipelines with automated testing and rollback support, reducing deployment time by 70%.',
    ],
  },
  {
    id: 'anetwork',
    title: 'Software Engineer',
    employer: 'Anetwork',
    startLabel: '10/2014',
    endLabel: '05/2016',
    location: 'Tehran, Iran',
    bullets: [
      'Migrated the proprietary internal ad platform to Laravel and built HTML5 ad formats, boosting maintainability and development velocity by 40%.',
      'Built a real-time customer support chat system using Socket.IO, reducing average response time by 50%.',
    ],
  },
] as const;

export const SKILLS: readonly SkillGroup[] = [
  {
    id: 'leadership',
    label: 'Leadership',
    items: [
      'Work Assignment',
      '1:1s & Mentoring',
      'Onboarding & Training',
      'Technical Hiring',
      'Cross-Team Architecture',
      'Release Ownership',
    ],
  },
  {
    id: 'backend',
    label: 'Backend & APIs',
    items: [
      'Node.js',
      'NestJS',
      'REST',
      'OpenAPI 3.1',
      'Socket.IO',
      'GraphQL',
      'System Design',
      'PHP / Laravel',
    ],
  },
  {
    id: 'frontend',
    label: 'Frontend',
    items: [
      'TypeScript',
      'React',
      'Next.js',
      'JavaScript (ES6+)',
      'TanStack Query',
      'Redux',
      'MobX',
      'Module Federation',
      'Design Systems (Storybook)',
      'WCAG / Accessibility',
    ],
  },
  {
    id: 'mobile-ai',
    label: 'Mobile & AI',
    items: [
      'React Native',
      'Expo Router',
      'LLM Pipelines (Gemini)',
      'Structured Fallbacks',
      'AI-Assisted Workflows',
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud & DevOps',
    items: [
      'AWS (Lambda, SQS, SNS, S3, Cognito, DynamoDB, Amplify)',
      'Docker',
      'Terraform',
      'CI/CD',
      'GitHub Actions',
      'GCP',
      'Datadog',
    ],
  },
  {
    id: 'testing-data',
    label: 'Testing & Data',
    items: [
      'Jest',
      'Vitest',
      'Cypress (E2E)',
      'Maestro E2E',
      'PostgreSQL',
      'MongoDB',
      'Redis',
      'Algolia',
      'Salesforce',
    ],
  },
] as const;

export const SPEAKING: SpeakingEntry = {
  title: 'Micro Frontends: From Savior to Dragon — Our Journey',
  event: 'Code Europe 2026 — Speaker',
  year: 2026,
};

export const OPEN_SOURCE: OpenSourceEntry = {
  title: 'DataDog/browser-sdk (PR #5366)',
  dateLabel: '12/2026',
  href: 'https://github.com/DataDog/browser-sdk/pull/5366',
  detail:
    'Authored a stack-trace parser fix merged upstream to preserve Firefox and Safari extension stack frames.',
};

export const CERTIFICATION: CertificationEntry = {
  issuer: 'Datadog',
  name: 'Beyond Collection: Building Observability with Logs',
  dateLabel: 'Nov 2025',
  credentialId: 'wva7ppcw29',
};

export const EDUCATION: EducationEntry = {
  degree: 'Bachelor of Science (BSc)',
  school: 'University of Tabriz',
  years: '2010 – 2014',
  field: 'Information Technology — Multimedia',
};

export const LANGUAGES = [
  { name: 'English', level: 'full professional', score: 5 },
  { name: 'German', level: 'elementary', score: 2 },
  { name: 'Persian', level: 'native', score: 5 },
] as const;

export const LANGUAGES_LINE =
  'English (full professional) · German (elementary) · Persian (native)';

export const ADDITIONAL_INFO = [
  'Based in Berlin, Germany',
  'English as working language in global teams',
  'Experienced in international remote collaboration',
] as const;

export const SELECTED_PROJECTS: readonly SelectedProject[] = [
  {
    id: 'real-time-platform',
    title: 'Real-Time Social & Location Platform',
    stackLine:
      'Backend, Mobile & AI · NestJS · Socket.IO · AWS · MongoDB · Expo · Gemini',
    bullets: [
      'Architected a 4-service NestJS monorepo (api, ws, workers, ai) with an OpenAPI 3.1 contract on AWS (Cognito, SQS, SNS, S3, Rekognition, Lambda); decoupled the Socket.IO real-time gateway from HTTP via SQS and built scheduled GDPR wipe workers.',
      'Built the React Native (Expo Router) mobile app with Apple/Google Sign-In, push notifications, maps/location, real-time chat, TanStack Query, Sentry/PostHog, and Maestro E2E tests.',
      'Designed a latency-bounded LLM pipeline (≤5s): deterministic logic ranks live Google Places venues while an isolated Gemini service writes only title/description copy, with deterministic template fallback.',
    ],
    caseStudySlug: 'real-time-platform',
  },
  {
    id: 'ticketing-platform',
    title: 'Multi-Vendor Ticketing & Commerce Platform',
    stackLine:
      'Serverless Backend · NestJS · AWS Lambda · Stripe Connect · DynamoDB · Gemini',
    bullets: [
      'Built a serverless NestJS API on AWS Lambda (Node 24) implementing Stripe Connect PaymentIntents with automated platform/vendor commission splits, PDF/QR ticket generation, and Cognito + Google OAuth.',
      'Implemented a Gemini JSON classification pipeline with strict parser validation and normalized binary tag scoring for catalog matching.',
    ],
    caseStudySlug: 'ticketing-platform',
  },
] as const;

export { AMIR_IDENTITY };
