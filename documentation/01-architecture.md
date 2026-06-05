# Architecture Overview

HouseHold is an offline-capable, mobile-first Progressive Web Application built with Angular 21. The architecture is designed around three principles: **offline-first data**, **modular AI agents**, and **zero vendor lock-in** through open-source tooling.

---

## Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend Framework | Angular 21 (latest) | Standalone components, Signals, SSR |
| UI Library | Angular Material 3 + SCSS | M3 tokens, responsive layouts |
| PWA | `@angular/service-worker` | Asset caching, offline shell |
| Backend / BaaS | [Appwrite](https://appwrite.io) | Auth, Database, Storage, Edge Functions, Sites |
| Local DB & Sync | [RxDB](https://rxdb.info) | Encrypted IndexedDB with Appwrite replication |
| AI Integration | Google Gemini API | Via Appwrite Edge Functions (key never exposed client-side) |
| Barcode / QR | `html5-qrcode` | Camera-based scanning |
| Item Identification | `ItemIdentificationService` | Unified Create/Find routing across barcode, QR, photo, NFC |
| Testing (Unit) | Vitest | Fast, Vite-native |
| Testing (E2E) | Playwright + `@axe-core/playwright` | Device matrix, accessibility |

---

## High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────┐
│                Angular PWA (Browser)                 │
│                                                     │
│  ┌───────────┐  ┌────────────┐  ┌───────────────┐  │
│  │  UI Layer  │  │  Signals   │  │ Service Worker│  │
│  │ (Material) │  │  (State)   │  │ (Cache/Offline│  │
│  └─────┬─────┘  └─────┬──────┘  └───────────────┘  │
│        │              │                              │
│  ┌─────▼──────────────▼──────────────────────────┐  │
│  │              RxDB (Local Collections)          │  │
│  │  Items · Locations · Events · Users            │  │
│  │  AES-encrypted · IndexedDB                     │  │
│  └─────────────────────┬──────────────────────────┘  │
└────────────────────────│────────────────────────────┘
                         │ Replication (push/pull + Realtime)
┌────────────────────────▼────────────────────────────┐
│                  Appwrite (Self-Hosted)               │
│                                                     │
│  Auth · Database · Storage · Edge Functions · Sites  │
│                                                     │
│  ┌─────────────────────────────────────────────┐   │
│  │           AI Edge Functions                  │   │
│  │  Vision · Valuation · Copywriter · Receipt   │   │
│  └─────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────┘
```

---

## Angular-Specific Architecture Decisions

### Standalone Components Only

All components **must** use `standalone: true`. There are no NgModules in this project.

```typescript
@Component({
  selector: 'app-item-card',
  standalone: true,
  imports: [NgOptimizedImage, MatCardModule],
  templateUrl: './item-card.html',
  styleUrl: './item-card.scss',
})
export class ItemCardComponent { }
```

### Signals for All UI State

State is managed exclusively through Angular Signals. No `BehaviorSubject`, `Subject`, or `ReplaySubject` for UI state.

```typescript
export class ItemListComponent {
  private readonly itemService = inject(ItemService);

  readonly items = toSignal(this.itemService.items$, { initialValue: [] });
  readonly searchTerm = signal('');
  readonly filtered = computed(() =>
    this.items().filter(i => i.name.includes(this.searchTerm()))
  );
}
```

RxDB observables are bridged to Signals via `toSignal()`:
```typescript
readonly items = toSignal(rxdb.collections.items.find().$, { initialValue: [] });
```

### Native Control Flow

Use Angular's native control flow exclusively. Legacy structural directives (`*ngIf`, `*ngFor`, `*ngSwitch`) are **not permitted**.

```html
@if (items().length > 0) {
  @for (item of items(); track item.id) {
    <app-item-card [item]="item" />
  }
} @else {
  <app-empty-state />
}

@defer (on viewport) {
  <app-item-detail [itemId]="selectedId()" />
}
```

### Image Optimisation

All item thumbnail images **must** use `NgOptimizedImage` to preserve Core Web Vitals on mobile:

```html
<img
  ngSrc="{{item.thumbnailUrl}}"
  width="300"
  height="300"
  loading="lazy"
  alt="{{item.name}}"
/>
```

### SSR / Hydration

The app is scaffolded with Angular SSR (`@angular/ssr`). The service worker only activates in the browser; SSR renders the initial shell for fast perceived load on mobile networks.

- Use `isPlatformBrowser()` guards before accessing `window`, `navigator`, or `IndexedDB`
- RxDB initialisation is deferred to `afterNextRender()` to prevent SSR hydration errors

---

## Strict TypeScript Configuration

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true
  }
}
```

`any` types are prohibited. Use `unknown` and type guards where the type cannot be inferred.

---

## SCSS Architecture

Global styles follow a mobile-first token system defined in `src/styles.scss`. Component styles are scoped and use Angular Material M3 design tokens via CSS custom properties.

See [`10-pwa-mobile-first.md`](10-pwa-mobile-first.md) for the full breakpoint and token system.

---

## Data Flow Summary

```
User Interaction
      │
      ▼
Angular Component (Signal read)
      │
      ▼
RxDB Collection (local IndexedDB, encrypted)
      │
      ├── UI never queries Appwrite directly for item data
      │
      └── RxDB Replication Plugin
                │
                ├── Push: local changes → Appwrite REST API
                └── Pull: Appwrite Realtime → local RxDB
```

The UI layer **never** queries Appwrite directly for item data. All reads go through RxDB, which handles caching, encryption, and conflict resolution transparently.

---

## Item Identification Service

`ItemIdentificationService` is the single entry point for all capture inputs (barcode, QR code, NFC UID, or photo). It abstracts the Create vs Find decision away from the UI:

```
Capture Input (any type)
        │
        ▼
ItemIdentificationService
        │
        ├─ 1. Exact RxDB lookup (barcodeId / qrCodeId / rfidId / id)
        │         │
        │    ┌────┴────────────────────────┐
        │    │ found (1)                   │ found (2+)
        │    ▼                             ▼
        │  Item Detail             Disambiguation screen
        │
        └─ 2. If photo + no exact match: AI Vision Agent (Find context)
                  │
             Fuzzy RxDB search on returned searchTerms
                  │
             ┌────┴──────────────────────┐
             │ match(es)                 │ no match
             ▼                           ▼
        Item Detail /             Add Item form
        Disambiguation            (pre-filled from
                                   AI Vision output)
```

See [`05-hardware-scanning.md`](05-hardware-scanning.md) for the full implementation details and per-method workflows.
