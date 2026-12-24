# amireslamdoust.github.io

Personal portfolio of **Amir Eslamdoust** — Tech Lead and Software Engineer (TypeScript, React, Node.js, AWS) in Berlin. Official Kollex title: Senior Frontend Engineer (Frontend Tech Lead).

Live: [https://amireslamdoust.github.io](https://amireslamdoust.github.io)

This site is a portfolio and a small **design system** demo: live brand themes, light/dark, token-driven CSS, and a ⌘K command palette. The repository structure is intentional — domain ports, facades, and adapters — so the source itself reads like Staff-level TypeScript.

## Stack

- Astro (static) + TypeScript (strict) + React islands
- CSS design tokens (OKLCH), no WebGL
- Vitest + Playwright (axe)
- GitHub Actions → GitHub Pages

## Architecture

```text
src/
  domain/           models, ports
  design-system/    tokens, icons, patterns
  features/         ThemeFacade, CommandRegistry, ContentQueryFacade
  shared/adapters/  localStorage + document theme adapters
  content/          site content as data
  pages/            composition root
```

## Scripts

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm ci
```

## CV

HTML `/cv` and a static PDF at `/cv/amir-es.pdf`.

See `docs/adr/0001-stack.md` for the stack decision.
