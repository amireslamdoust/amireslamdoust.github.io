import type { CaseStudyDetail } from '@domain/models/case-study';
import type {
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  Highlight,
  SkillGroup,
  SpeakingEntry,
} from '@domain/models/experience';
import { AMIR_IDENTITY } from '@domain/models/identity';

export const META_DESCRIPTION =
  'Tech lead in Berlin. TypeScript, React, and Node.js. Senior Frontend Engineer and Frontend Tech Lead at Kollex.';

export const KOLLEX_TITLE_LINE =
  'Kollex: Senior Frontend Engineer · Frontend Tech Lead across Web Shop, Merchant Center, and Backoffice.';

export const ABOUT_PARAGRAPHS = [
  `I work in Berlin as a hands-on tech lead, with 12 years in TypeScript, React, and Node.js. At Kollex, a B2B beverage-ordering platform, my official title is Senior Frontend Engineer. I am Frontend Tech Lead for Web Shop, Merchant Center, and Backoffice, and I own the shared platform behind six applications.`,
  `I also designed and built an internal AI-agent developer-tooling platform — MCP servers, agent roles, a skill system, and a recorded human review gate that CI and the installer both enforce. Alongside employed work I have designed, built, and shipped two SaaS products solo, including Stripe payments. I presented “Micro Frontends: From Savior to Dragon — Our Journey” at Code Europe 2026.`,
] as const;

export const POSITIONING =
  'Hands-on tech lead. Frontend architecture and delivery ownership: D2B checkout, OpenAPI contracts, and release ownership across six applications.';

export const CV_SUMMARY =
  'Hands-on tech lead with 12 years of building production web products. At Kollex (B2B ordering platform) I lead the frontend of three web products and make most architecture decisions across about 5 teams. Recent work: REST and OpenAPI contracts, micro frontends, a complex multi-provider D2B checkout, Datadog observability and release ownership. Earlier team lead of 5–8 engineers. Speaker at Code Europe 2026.';

export const HIGHLIGHTS: readonly Highlight[] = [
  {
    id: 'checkout',
    label: 'Checkout',
    detail:
      'D2B checkout. Payment methods switch between Arvato (PayPal) and Mollie under merchant-specific rules.',
  },
  {
    id: 'contracts',
    label: 'Contracts',
    detail:
      'OpenAPI-generated SDKs. 66 legacy endpoints down to 0. TypeScript any in Merchant Center from 155 to 6.',
  },
  {
    id: 'platform',
    label: 'Platform',
    detail:
      'Component library 2.0, 3.0, and 4.3. Node 24 across the web apps. Datadog RUM and Logs.',
  },
  {
    id: 'ios',
    label: 'iOS',
    detail: 'Shipped iOS apps with React Native and Expo.',
  },
  {
    id: 'agents',
    label: 'Agents',
    detail:
      'Internal AI-agent platform. Recorded human review gate, enforced in CI and in the installer.',
  },
];

export const CASE_STUDIES: readonly CaseStudyDetail[] = [
  {
    slug: 'shared-frontend-platform',
    order: 1,
    cardTitle: 'Checkout and the shared frontend platform',
    title: 'Checkout, contracts, and the platform behind six applications',
    pageTitle: 'Kollex frontend platform — Amir Eslamdoust',
    context:
      'Kollex · Senior Frontend Engineer, Frontend Tech Lead · Apr 2021–present',
    tags: [
      'TypeScript',
      'React',
      'OpenAPI',
      'Payments',
      'Design systems',
      'Node.js',
    ],
    outcomeLine:
      'D2B checkout, OpenAPI SDKs, and component library releases through 4.3.',
    summary:
      'Official title: Senior Frontend Engineer. I am Frontend Tech Lead for Web Shop, Merchant Center, and Backoffice. I make most of the architecture decisions across about five teams and stay hands-on. The platform grew from 500 to 5,000+ active customers.',
    problem:
      'The products had to behave as one commerce system: shared UI, stable API contracts, and a D2B checkout that can change payment method per merchant. Duplicated clients and loose types would have made every integration slower.',
    constraints:
      'This was not a greenfield redesign. Teams had to keep shipping while the platform grew. Payment rules differ by merchant. The promotions micro frontend had to be introduced, and later removed, without a rewrite.',
    approach:
      'I moved the API layer from GraphQL back to REST with OpenAPI contracts and introduced micro frontends with Module Federation. I later folded that promotions micro frontend back into the main apps. I migrated Merchant Center and Backoffice off AppSync and a monolithic API client onto typed SDKs, taking 66 legacy endpoints down to 0, and reduced TypeScript any in Merchant Center from 155 to 6. The Web Shop checkout switches payment methods between Arvato (PayPal) and Mollie under merchant-specific rules, including redirect and polling, failed-payment recovery, abandoned-order cancellation, shipping options, and mandatory VAT and credit balance. Shared foundations behind six applications include a multi-theme component library (releases 2.0, 3.0, and 4.3), an analytics library, and end-to-end suites. I replaced LogRocket with Datadog RUM and Logs (with source maps), upgraded the web apps to Node 24, shipped a same-day Node.js security hotfix on 3 apps, and shipped iOS apps with React Native and Expo.',
    outcome:
      'Cross-team integration became 60% faster, and delivery velocity rose by 25%. Support tickets fell by 30% by tracing recurring issues to root causes. On promotions, the team reached a 4-day median cycle time and 5.2 deploys per week in its first 12 weeks. Quality bar: 90%+ unit coverage, 100% integration coverage for endpoints, and Cypress in CI.',
    roleHonesty:
      'My official title is Senior Frontend Engineer. Frontend Tech Lead is the scope — architecture, delivery ownership, the main implementation, interviewing essentially all frontend hires, and mentoring. It is not an Engineering Manager title.',
    limits:
      'I do not republish internal product UI. Architecture diagrams on this site are original schematics, not employer screenshots.',
    tech: [
      'React',
      'TypeScript',
      'Node.js',
      'Storybook',
      'Design tokens',
      'Module Federation',
      'OpenAPI',
      'REST',
      'Arvato',
      'Mollie',
      'React Native',
      'Expo',
      'Jest',
      'Cypress',
      'Datadog',
      'Sentry',
    ],
    diagramId: 'platform',
  },
  {
    slug: 'ai-agent-tooling',
    order: 2,
    cardTitle: 'An internal AI-agent platform with a human review gate',
    title: 'Making coding agents usable — and safe — for an engineering organisation',
    pageTitle: 'AI-agent tooling — Amir Eslamdoust',
    context: 'Kollex · Internal developer tooling',
    tags: ['MCP', 'Agent tooling', 'CI', 'Security', 'TypeScript', 'DX'],
    outcomeLine:
      'Designed and built the platform used across engineering teams that write code, with a recorded human review that CI and the installer both enforce.',
    summary:
      'I designed and built an internal AI-agent developer-tooling platform and rolled it out across the engineering organisation. It is not a chat demo. It is a set of contracts, roles, skills and install rules that let teams use coding agents without giving up review.',
    problem:
      'Coding agents are useful, and they are also good at making changes nobody can explain. The hard part is not calling a model. The hard part is giving an organisation shared context, clear roles, and a safety rule that still holds when someone is in a hurry.',
    constraints:
      'Credentials and third-party tools could not be handled casually. Install paths had to be enforceable in CI, not only in a wiki. Different teams would use different agent engines, so the contract had to sit above a single vendor.',
    approach:
      'The platform has two MCP servers: one for shared memory, and one with read-only integrations to Jira, Datadog, GitHub, Figma and Miro, with locked-down credential handling. Eight agent roles run across Claude Code, Codex, Copilot and Gemini, with policy-enforced read/write access per role. A tiered skill system and an AGENTS.md contract describe how agents are supposed to work. The most important rule is the reviewed-decision gate: nothing installs without a recorded human review, and both CI and the installer refuse to proceed without it. I ran this as an internal product, with a plugin marketplace, auto-update, and SHA-versioned releases.',
    outcome:
      'Engineering teams that write code use the skill-based platform. The safety rule is enforced in tooling, not only in documentation: CI and the installer both require a recorded human review before anything installs. I am not publishing an adoption percentage or a time-saved metric.',
    roleHonesty:
      'This is internal tooling. I cannot show private prompts, credentials, or customer data. The public write-up is an illustration of the idea, not a copy of the internal system.',
    limits:
      'No internal repo names, credentials, or proprietary prompts appear on this site.',
    tech: [
      'MCP',
      'Agent roles',
      'CI enforcement',
      'Plugin packaging',
      'GitHub',
      'Claude Code',
      'Codex',
      'Copilot',
      'Gemini',
    ],
    diagramId: 'agents',
  },
  {
    slug: 'saas-products',
    order: 3,
    cardTitle: 'SaaS products I designed and shipped solo',
    title: 'Designing, building and shipping SaaS products on my own',
    pageTitle: 'Solo SaaS products — Amir Eslamdoust',
    context: 'Independent',
    tags: ['Full-stack', 'Stripe', 'Product', 'TypeScript'],
    outcomeLine:
      'I built the backend, the frontend, and Stripe payments myself, and I shipped the products, not just prototypes.',
    summary:
      'Alongside my employed work, I have designed and built two SaaS products solo. For both, I owned the backend, the frontend, and Stripe payments, and I took them to a shipped state.',
    problem:
      'I wanted to own a product end to end, including the unglamorous parts — accounts, billing, and production operations — not only the interface.',
    constraints:
      'One person, so the stack and the scope had to stay small enough to operate. Payments had to be real, not a mocked checkout.',
    approach:
      'I designed and implemented the product surfaces and the backend, and I integrated Stripe for the payment flow (front and back). On one personal project I also built a small personalized assistant feature that recommended actions from a user’s profile and behavioral history. That feature is real, and it is a feature, not an AI platform.',
    outcome:
      'The products shipped with real payment flows. I am not publishing revenue, user counts, or product names.',
    limits:
      'Product names stay private. Diagrams stay generic on purpose.',
    tech: ['TypeScript', 'Node.js', 'React', 'Stripe', 'AWS'],
  },
] as const;

export const EXPERIENCE: readonly ExperienceEntry[] = [
  {
    id: 'kollex',
    title: 'Senior Frontend Engineer',
    employer: 'Kollex',
    startLabel: 'Apr 2021',
    endLabel: 'present',
    location: 'Berlin, Germany',
    blurb:
      'B2B beverage-ordering platform (joint venture of Coca-Cola, Bitburger, Krombacher, Chef Culinar)',
    current: true,
    bullets: [
      'Frontend Tech Lead for Web Shop, Merchant Center, and Backoffice. Most architecture decisions across about five teams, still hands-on. Technical interviewer for essentially all frontend hires; mentor engineers across teams. The platform grew from 500 to 5,000+ active customers.',
      'Moved the API layer from GraphQL back to REST with OpenAPI contracts and introduced micro frontends (Module Federation): 60% faster cross-team integration and 25% higher delivery velocity. Promotions reached a 4-day median cycle time and 5.2 deploys per week in its first 12 weeks; that micro frontend was later folded back into the main apps.',
      'Built the Web Shop checkout for D2B orders. Payment methods switch between Arvato (PayPal) and Mollie under merchant-specific rules: redirect and polling, failed-payment recovery, abandoned-order cancellation, shipping options, and mandatory VAT and credit balance.',
      'Migrated Merchant Center and Backoffice off AppSync and a monolithic API client onto OpenAPI-generated TypeScript SDKs, including 66 legacy endpoints down to 0. Reduced TypeScript any in Merchant Center from 155 to 6.',
      'Shared foundations behind six frontend applications: multi-theme component library (releases 2.0, 3.0, and 4.3), analytics and tracking library, and end-to-end suites.',
      'Production and release ownership: Datadog RUM and Logs with source maps, replacing LogRocket. Node 24 across all web apps, and a same-day Node.js security hotfix on 3 apps.',
      'Quality bar: 90%+ unit coverage, 100% integration coverage for endpoints, and Cypress in CI. Cut support tickets by 30% by tracing recurring issues to root causes.',
      'Shipped iOS apps with React Native and Expo. Use AI coding agents (Claude Code, Cursor) with plan-first blueprints, and review every change before it ships.',
    ],
  },
  {
    id: 'lendis',
    title: 'Full Stack Engineer',
    employer: 'Lendis',
    startLabel: 'Aug 2019',
    endLabel: 'Mar 2021',
    location: 'Berlin, Germany',
    blurb: 'B2B office-equipment rental',
    bullets: [
      'Built the React frontend for the whole system and worked on the Laravel backend (Django alongside) in a team of three.',
      'Built the Salesforce integration, a Sales and Logistics backoffice app, Python sync scripts, and Algolia search with access levels.',
      'Moved the website from WordPress to Gatsby, introduced GCP alongside AWS, and turned product metadata from Google Sheets into a relational dataset.',
    ],
  },
  {
    id: 'bookingkit',
    title: 'Full Stack Engineer',
    employer: 'Bookingkit',
    startLabel: 'Oct 2018',
    endLabel: 'Jul 2019',
    location: 'Berlin, Germany',
    blurb: 'Booking software for tours and activities',
    bullets: [
      'Raised SLA from below 70% to 100%. During a full payment-system outage, rolled back fast, found and fixed the bug, and redeployed.',
      'Built Italian VAT reporting and the SumUp POS integration on a PHP backend; added native-language support for vendors; kept the booking widget working down to IE6.',
    ],
  },
  {
    id: 'parand',
    title: 'Team Lead',
    employer: 'Parand Tech Group',
    startLabel: 'May 2017',
    endLabel: 'Sep 2018',
    location: 'Tehran, Iran',
    bullets: [
      'Led a team of 5–8 engineers, including 1:1s, replacing a legacy MVC system with Laravel and Angular. Delivered a multi-lingual product with remote teams in Denmark and the UK.',
    ],
  },
  {
    id: 'laitec',
    title: 'Senior Full Stack Engineer',
    employer: 'Sharif University of Technology (LAITEC)',
    startLabel: 'Jun 2016',
    endLabel: 'Apr 2017',
    location: 'Tehran, Iran',
    bullets: [
      'Turned an offline registration system into an online platform; introduced PHPUnit, phpmd and CI/CD.',
    ],
  },
  {
    id: 'anetwork',
    title: 'Software Engineer',
    employer: 'Anetwork',
    startLabel: 'Oct 2014',
    endLabel: 'May 2016',
    location: 'Tehran, Iran',
    bullets: [
      'Built HTML5 ads, migrated the platform to Laravel, and built a Socket.IO support chat.',
    ],
  },
] as const;

export const SKILLS: readonly SkillGroup[] = [
  {
    id: 'frontend',
    label: 'Frontend',
    items: [
      'React',
      'TypeScript',
      'Next.js',
      'Design systems',
      'Storybook',
      'Micro frontends',
      'TanStack Query',
    ],
  },
  {
    id: 'backend',
    label: 'Backend',
    items: ['Node.js', 'NestJS', 'REST', 'OpenAPI', 'GraphQL', 'Socket.IO'],
  },
  {
    id: 'ai',
    label: 'AI tooling',
    items: [
      'MCP servers',
      'Agent roles & skills',
      'Review gates',
      'Claude Code / Codex / Copilot / Gemini',
    ],
  },
  {
    id: 'cloud',
    label: 'Cloud & DevOps',
    items: ['AWS', 'Terraform', 'Docker Compose', 'GitHub Actions', 'CI/CD'],
  },
  {
    id: 'quality',
    label: 'Quality & observability',
    items: ['Jest', 'React Testing Library', 'Cypress', 'Datadog RUM & Logs', 'Sentry', 'PostHog'],
  },
  {
    id: 'data',
    label: 'Data',
    items: ['PostgreSQL', 'MongoDB', 'DynamoDB', 'Redis', 'Algolia'],
  },
  {
    id: 'mobile',
    label: 'Mobile',
    items: ['React Native (Expo)'],
  },
  {
    id: 'payments',
    label: 'Payments',
    items: ['Mollie', 'PayPal (Arvato)', 'SumUp', 'Stripe'],
  },
] as const;

export const SPEAKING: SpeakingEntry = {
  title: 'Micro Frontends: From Savior to Dragon — Our Journey',
  event: 'Code Europe',
  year: 2026,
};

export const CERTIFICATION: CertificationEntry = {
  issuer: 'Datadog',
  name: 'Beyond Collection: Building Observability with Logs',
};

export const EDUCATION: EducationEntry = {
  degree: 'BSc Information Technology (Multimedia)',
  school: 'University of Tabriz',
  years: '2010–2014',
};

export const LANGUAGES_LINE =
  'English (C1, full professional) · German (elementary) · Persian (native)';

export { AMIR_IDENTITY };
