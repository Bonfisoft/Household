# HouseHold

[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL%20v3-blue.svg)](LICENSE)

**An offline-first, mobile-first Progressive Web Application for home inventory management and garage sale staging.** HouseHold bridges the gap between cataloguing household assets and listing them for resale — with AI-powered item recognition, encrypted local storage, real-time multi-device sync, and frictionless marketplace listing generation.

---

## Tech Stack

| | |
|---|---|
| **Frontend** | Angular 21 · Standalone components · Signals · Native control flow |
| **UI** | Angular Material 3 · SCSS · Mobile-first responsive |
| **PWA** | `@angular/service-worker` · Offline shell · Background sync |
| **Backend** | [Appwrite](https://appwrite.io) — Auth · Database · Storage · Edge Functions · Sites |
| **Local DB** | RxDB · AES-256 encryption · Appwrite replication |
| **AI** | Google Gemini / OpenAI / Anthropic via Appwrite Edge Functions |
| **Scanning** | `html5-qrcode` · Web NFC API (Android) |
| **Testing** | Vitest · Playwright · `@axe-core/playwright` · Lighthouse CI |

---

## Documentation

| # | Document | Description |
|---|---|---|
| 01 | [Architecture](documentation/01-architecture.md) | Tech stack, Angular patterns, data flow, code standards |
| 02 | [Data Models](documentation/02-data-models.md) | Entity schemas — Items, Locations (tree), Users, Events |
| 03 | [Offline & Sync](documentation/03-offline-sync.md) | RxDB, AES encryption, Appwrite replication, conflict resolution |
| 04 | [AI Agents](documentation/04-ai-agents.md) | Vision, Valuation, Copywriter, and Receipt Parser agents |
| 05 | [Hardware Scanning](documentation/05-hardware-scanning.md) | Barcode/QR scanning, NFC/RFID, QR label printing |
| 06 | [Marketplace Syndication](documentation/06-marketplace-syndication.md) | Frictionless listing flow, Web Share API, deep links |
| 07 | [Auth & Users](documentation/07-auth-and-users.md) | Appwrite Auth, invite links, kiosk mode |
| 08 | [Testing Strategy](documentation/08-testing-strategy.md) | TDD, Vitest, Playwright device matrix, Axe, Lighthouse CI |
| 09 | [Phased Roadmap](documentation/09-phased-roadmap.md) | 8-phase development plan with Phase backlogs |
| 10 | [PWA & Mobile-First](documentation/10-pwa-mobile-first.md) | Manifest, service worker, install prompt, SCSS breakpoints |
| 11 | [Suggested Features](documentation/11-suggested-features.md) | Future enhancement ideas and contribution opportunities |
| 12 | [Contributing Guide](documentation/12-contributing.md) | Branching, commits, PR checklist, TDD rules, code style |
| 13 | [Deploy — Appwrite Sites](documentation/13-deployment-appwrite-sites.md) | Host the PWA via Appwrite Sites (cloud or self-hosted) |
| 14 | [Deploy — Self-Hosted](documentation/14-deployment-self-hosted.md) | Docker Compose + Portainer stack, backups, upgrades |

---

## Quick Start

```bash
# Install dependencies
npm install

# Start dev server
npm start

# Run tests
npm test
```

For backend setup, see [Deploy — Self-Hosted](documentation/14-deployment-self-hosted.md) or [Deploy — Appwrite Sites](documentation/13-deployment-appwrite-sites.md).

---

## Contributing

HouseHold is open-source. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to get involved — branching strategy, commit conventions, TDD requirements, and the PR checklist.

---

## License

HouseHold is licensed under the [GNU Affero General Public License v3.0](LICENSE) (AGPL-3.0). Any modifications — including those deployed as a network service — must be made available under the same license.