# Quality bar

## Automated

- `pnpm lint:content` — forbidden product names, phone, MSc
- `pnpm test` — ThemeFacade, CommandRegistry, content policy
- `pnpm build` — static Astro output
- CI + Deploy workflows on `main`
- Playwright smoke + axe (`pnpm test:e2e` after `pnpm build`)
- `pnpm cv:pdf` — rebuilds the site and overwrites `public/cv/amir-eslamdoust.pdf` from the `/cv` page. Commit that file with CV copy changes. The live download is the static file.

## Manual / follow-up

- Lighthouse (mobile + desktop) on production: target 95+ Performance / A11y / Best Practices / SEO
- VoiceOver pass on home + one case study
- Theme switcher across Neutral / Ink / Field × light / dark
