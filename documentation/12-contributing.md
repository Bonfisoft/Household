# Contributing Guide

This document is the detailed contributing reference. For the quick-start version, see [`CONTRIBUTING.md`](../CONTRIBUTING.md) at the repository root.

---

## Philosophy

HouseHold is built by people who use it. Contributions should solve real problems for real households. We value:

- **Simplicity** over feature bloat
- **Offline-first reliability** over online convenience
- **Mobile usability** over desktop polish
- **Test coverage** over speed of delivery

---

## Development Environment Setup

### Prerequisites

- Node.js 20+ and npm 11+
- Docker (for local Appwrite instance)
- Angular CLI: `npm install -g @angular/cli`

### Steps

1. Fork the repository on GitHub.
2. Clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/household.git
   cd household
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Set up a local Appwrite instance (see [`14-deployment-self-hosted.md`](14-deployment-self-hosted.md)).
5. Copy the environment template:
   ```bash
   cp src/environments/environment.template.ts src/environments/environment.ts
   ```
6. Fill in your local Appwrite project credentials in `environment.ts`.
7. Start the dev server:
   ```bash
   npm start
   ```
8. Run the test suite to verify your setup:
   ```bash
   npm test
   ```

---

## Branching Strategy

All work happens off the `develop` branch. `main` is reserved for tagged releases only.

| Branch prefix | Purpose | Example |
|---|---|---|
| `feat/` | New features | `feat/receipt-parser-agent` |
| `fix/` | Bug fixes | `fix/offline-sync-conflict` |
| `docs/` | Documentation only | `docs/deployment-guide` |
| `test/` | Tests without feature changes | `test/scanner-e2e` |
| `chore/` | Tooling, deps, config | `chore/upgrade-angular-21` |
| `perf/` | Performance improvements | `perf/image-lazy-loading` |
| `refactor/` | Code restructuring (no behaviour change) | `refactor/location-service` |

---

## Commit Message Format

HouseHold uses [Conventional Commits](https://www.conventionalcommits.org/). Commits that don't follow this format are rejected by the CI lint step.

```
<type>(<scope>): <short summary in imperative mood>

[optional longer description]

[optional footer: Closes #<issue>, BREAKING CHANGE: ...]
```

### Types

| Type | When to use |
|---|---|
| `feat` | A new feature |
| `fix` | A bug fix |
| `docs` | Documentation changes only |
| `style` | Formatting, whitespace (no logic change) |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `test` | Adding or updating tests |
| `chore` | Build process, dependency updates, tooling |
| `perf` | Performance improvements |
| `ci` | CI/CD configuration changes |

### Scopes (recommended)

`auth`, `scanner`, `items`, `locations`, `ai`, `sync`, `pwa`, `ui`, `deployment`, `docs`

### Examples

```
feat(scanner): add QR label generation with print stylesheet
fix(sync): resolve last-write-wins race on concurrent offline edits
docs(deployment): add Portainer stack import instructions
test(ai): add unit tests for receipt parser edge cases
chore(deps): upgrade rxdb to 15.x
```

---

## Pull Request Process

1. **Open an issue first** for anything beyond a trivial fix or docs update. Discuss the approach before writing code.
2. Create your branch from `develop`.
3. Write tests **before** writing implementation code (TDD).
4. Complete the PR checklist (reproduced in the PR template).
5. Target the `develop` branch for your PR.
6. A maintainer will review within 5 business days.
7. Address review feedback promptly (within 2 weeks, or the PR will be closed).

### PR Checklist

- [ ] Branch is up to date with `develop`
- [ ] All tests pass (`npm test`)
- [ ] New logic has unit test coverage (Vitest)
- [ ] Critical user flows covered by E2E tests (Playwright)
- [ ] Axe accessibility assertions pass
- [ ] Lighthouse budget not regressed
- [ ] All components are `standalone: true`
- [ ] Only Angular Signals used for UI state (no `BehaviorSubject`)
- [ ] Native control flow only (`@if`, `@for`, `@defer`)
- [ ] No debug `console.log` left in code
- [ ] PR description references the related issue

---

## Code Style Rules

All code must pass Prettier formatting and ESLint checks before a PR can be merged.

```bash
npx prettier --write .     # Format all files
npx eslint src --fix       # Auto-fix lint issues
```

Key rules:
- **TypeScript strict mode** — no `any`, no implicit `any`
- **No `ngIf`/`ngFor`** — native control flow only
- **Standalone components** — no NgModules
- **Signal state** — no RxJS subjects for UI state
- **`NgOptimizedImage`** — required for all item/location images
- **No newline at end of file** (enforced by `.editorconfig`)

---

## Issue Templates

Use the appropriate GitHub issue template:

- **Bug Report** — Steps to reproduce, expected vs actual, device/browser info, screenshots
- **Feature Request** — Problem statement, proposed solution, alternatives considered
- **Documentation** — Which doc file, what's wrong or missing

For **security vulnerabilities**: do not open a public issue. Email the maintainers directly.

---

## Licensing

By submitting a pull request, you confirm that your contribution is your original work and you agree to license it under the **GNU Affero General Public License v3.0** (AGPL-3.0). See [`LICENSE`](../LICENSE) in the repository root.

This means any modifications — including those deployed as a hosted network service — must remain open-source under the same license.
