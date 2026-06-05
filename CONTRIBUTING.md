# Contributing to HouseHold

HouseHold is an open-source project and we welcome contributions of all kinds — bug fixes, features, documentation, and translations.

---

## Code of Conduct

Be respectful and constructive. We follow the [Contributor Covenant v2.1](https://www.contributor-covenant.org/version/2/1/code_of_conduct/).

---

## Getting Started

1. Fork the repository and clone your fork.
2. Install dependencies: `npm install`
3. Start the dev server: `npm start`
4. Run the test suite: `npm test`

See [`documentation/13-deployment-appwrite-sites.md`](documentation/13-deployment-appwrite-sites.md) and [`documentation/14-deployment-self-hosted.md`](documentation/14-deployment-self-hosted.md) for backend setup.

---

## Branching Strategy

| Branch | Purpose |
|---|---|
| `main` | Stable, tagged releases only |
| `develop` | Integration branch — target all PRs here |
| `feat/<short-desc>` | New features |
| `fix/<short-desc>` | Bug fixes |
| `docs/<short-desc>` | Documentation only |
| `chore/<short-desc>` | Tooling, deps, config |
| `test/<short-desc>` | Test additions without feature changes |

---

## Commit Conventions

This project uses [Conventional Commits](https://www.conventionalcommits.org/).

```
<type>(<scope>): <short summary>

[optional body]

[optional footer(s)]
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `perf`, `ci`

**Examples:**
```
feat(scanner): add QR label print flow
fix(offline-sync): resolve LWW conflict on concurrent edits
docs(deployment): add Portainer stack instructions
test(ai-service): add unit tests for receipt parser agent
```

Commits that do not follow this format will be rejected by the CI lint step.

---

## Pull Request Checklist

Before opening a PR against `develop`, confirm all of the following:

- [ ] Branch is up to date with `develop`
- [ ] All existing tests pass (`npm test`)
- [ ] New code is covered by unit tests (Vitest)
- [ ] Critical user flows have E2E coverage (Playwright)
- [ ] `@axe-core/playwright` accessibility assertions pass
- [ ] Lighthouse performance budget is met (see [`documentation/08-testing-strategy.md`](documentation/08-testing-strategy.md))
- [ ] No `console.log` or debug artifacts left in code
- [ ] All components are `standalone: true`
- [ ] State is managed via Angular Signals — no `BehaviorSubject` for UI state
- [ ] Native control flow used (`@if`, `@for`, `@defer`) — no legacy directives
- [ ] PR description references the related issue (`Closes #<n>`)

---

## TDD Requirement

HouseHold follows strict **Test-Driven Development**. For any non-trivial logic:

1. Write a failing test first (Red)
2. Write the minimal code to make it pass (Green)
3. Refactor without breaking tests (Refactor)

PRs that add features without corresponding tests will not be merged.

---

## Code Style

- **Formatter:** Prettier (config at `.prettierrc`) — run `npx prettier --write .` before committing
- **Linter:** ESLint with Angular rules
- **TypeScript:** `strict: true`, `noImplicitAny: true` — no `any` types
- **SCSS:** Component styles scoped; global tokens in `styles.scss`
- **No newline at end of file** (enforced by `.editorconfig`)

---

## Filing Issues

- **Bug reports:** Use the Bug Report issue template. Include steps to reproduce, expected vs actual behaviour, and device/browser info.
- **Feature requests:** Use the Feature Request template. Describe the problem being solved, not just the solution.
- **Security vulnerabilities:** Do **not** open a public issue. Email the maintainers directly.

---

## Licensing

By contributing, you agree that your contributions will be licensed under the **GNU Affero General Public License v3.0** (AGPL-3.0). See [`LICENSE`](LICENSE) for the full license text.

This means any modifications you contribute — including those deployed as a hosted network service — must remain open-source under the same license.
