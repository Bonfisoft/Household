# PWA & Mobile-First Development

HouseHold is designed as a **mobile-first Progressive Web Application**. Every layout, interaction, and performance decision starts from the smallest screen and scales up. This document covers the PWA checklist, SCSS system, responsive patterns, and current implementation gaps.

---

## Current Implementation Gaps

These items are not yet implemented and must be addressed in Phase 1:

| Gap | Status | File |
|---|---|---|
| `manifest.webmanifest` | ❌ Missing | `public/manifest.webmanifest` |
| `@angular/service-worker` | ❌ Not installed | `package.json` |
| PWA install prompt component | ❌ Missing | `src/app/shared/pwa-install-prompt/` |
| Shell layout route | ❌ `app.routes.ts` is empty | `src/app/app.routes.ts` |
| Mobile-first SCSS system | ❌ `styles.scss` is empty | `src/styles.scss` |
| `NgOptimizedImage` | ❌ Not wired to any component | All item image components |
| Splash screens / icons | ❌ Missing | `public/icons/` |

---

## Web App Manifest

Create `public/manifest.webmanifest`:

```json
{
  "name": "HouseHold",
  "short_name": "HouseHold",
  "description": "Offline-first home inventory and garage sale manager",
  "start_url": "/",
  "display": "standalone",
  "orientation": "portrait-primary",
  "background_color": "#1a1a2e",
  "theme_color": "#6750A4",
  "categories": ["utilities", "lifestyle"],
  "icons": [
    { "src": "/icons/icon-72.png",   "sizes": "72x72",   "type": "image/png" },
    { "src": "/icons/icon-96.png",   "sizes": "96x96",   "type": "image/png" },
    { "src": "/icons/icon-128.png",  "sizes": "128x128", "type": "image/png" },
    { "src": "/icons/icon-144.png",  "sizes": "144x144", "type": "image/png", "purpose": "any" },
    { "src": "/icons/icon-152.png",  "sizes": "152x152", "type": "image/png" },
    { "src": "/icons/icon-192.png",  "sizes": "192x192", "type": "image/png", "purpose": "maskable" },
    { "src": "/icons/icon-384.png",  "sizes": "384x384", "type": "image/png" },
    { "src": "/icons/icon-512.png",  "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ],
  "screenshots": [
    {
      "src": "/screenshots/mobile-home.png",
      "sizes": "390x844",
      "type": "image/png",
      "form_factor": "narrow",
      "label": "Item list view"
    }
  ],
  "shortcuts": [
    {
      "name": "Add Item",
      "short_name": "Add",
      "url": "/items/new",
      "icons": [{ "src": "/icons/shortcut-add.png", "sizes": "96x96" }]
    },
    {
      "name": "Scan",
      "short_name": "Scan",
      "url": "/scan",
      "icons": [{ "src": "/icons/shortcut-scan.png", "sizes": "96x96" }]
    }
  ]
}
```

Link in `index.html`:
```html
<link rel="manifest" href="manifest.webmanifest" />
<meta name="theme-color" content="#6750A4" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="default" />
<link rel="apple-touch-icon" href="/icons/icon-192.png" />
```

---

## Service Worker — `@angular/service-worker`

Install:
```bash
ng add @angular/pwa
```

### Caching Strategies (`ngsw-config.json`)

```json
{
  "index": "/index.html",
  "assetGroups": [
    {
      "name": "app-shell",
      "installMode": "prefetch",
      "resources": {
        "files": ["/favicon.ico", "/index.html", "/*.css", "/*.js"]
      }
    },
    {
      "name": "assets",
      "installMode": "lazy",
      "updateMode": "prefetch",
      "resources": {
        "files": ["/icons/**", "/screenshots/**"]
      }
    }
  ],
  "dataGroups": [
    {
      "name": "item-images",
      "urls": ["https://*.appwrite.io/v1/storage/**"],
      "cacheConfig": {
        "strategy": "performance",
        "maxSize": 200,
        "maxAge": "7d",
        "timeout": "5s"
      }
    }
  ]
}
```

- **App shell** (HTML, CSS, JS): `cache-first` — instant load from cache
- **Item images**: `stale-while-revalidate` with 7-day TTL and 200-image limit
- **API data**: Served from RxDB (IndexedDB), not the service worker

---

## PWA Install Prompt

```typescript
@Component({
  selector: 'app-pwa-install-prompt',
  standalone: true,
  template: `
    @if (showPrompt()) {
      <mat-card class="install-prompt">
        <mat-card-content>
          <p>Add HouseHold to your home screen for the best experience.</p>
        </mat-card-content>
        <mat-card-actions>
          <button mat-button (click)="dismiss()">Not now</button>
          <button mat-flat-button color="primary" (click)="install()">Install</button>
        </mat-card-actions>
      </mat-card>
    }
  `,
})
export class PwaInstallPromptComponent {
  private deferredPrompt = signal<any>(null);
  readonly showPrompt = computed(() => !!this.deferredPrompt());

  constructor() {
    fromEvent(window, 'beforeinstallprompt').pipe(take(1)).subscribe((e: any) => {
      e.preventDefault();
      this.deferredPrompt.set(e);
    });
  }

  async install(): Promise<void> {
    const prompt = this.deferredPrompt();
    if (!prompt) return;
    prompt.prompt();
    await prompt.userChoice;
    this.deferredPrompt.set(null);
  }

  dismiss(): void {
    this.deferredPrompt.set(null);
  }
}
```

---

## Mobile-First SCSS System

### Breakpoints

```scss
// src/styles.scss — breakpoints (mobile-first, min-width)
$breakpoints: (
  'sm':  480px,   // Large phones (landscape)
  'md':  768px,   // Tablets portrait
  'lg':  1024px,  // Tablets landscape / small laptops
  'xl':  1280px,  // Desktops
);

@mixin respond-to($bp) {
  @media (min-width: map-get($breakpoints, $bp)) {
    @content;
  }
}
```

Usage:
```scss
.item-grid {
  display: grid;
  grid-template-columns: 1fr;           // Mobile: single column
  gap: 16px;

  @include respond-to('sm') {
    grid-template-columns: repeat(2, 1fr);
  }

  @include respond-to('md') {
    grid-template-columns: repeat(3, 1fr);
  }

  @include respond-to('xl') {
    grid-template-columns: repeat(4, 1fr);
  }
}
```

### Design Tokens (M3)

```scss
:root {
  // Angular Material M3 custom colour scheme
  --md-sys-color-primary: #6750A4;
  --md-sys-color-on-primary: #FFFFFF;
  --md-sys-color-surface: #FFFBFE;
  --md-sys-color-on-surface: #1C1B1F;

  // Spacing
  --spacing-xs: 4px;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --spacing-lg: 24px;
  --spacing-xl: 32px;

  // Touch targets (minimum 48dp)
  --touch-target-min: 48px;
}

@media (prefers-color-scheme: dark) {
  :root {
    --md-sys-color-primary: #D0BCFF;
    --md-sys-color-on-primary: #381E72;
    --md-sys-color-surface: #1C1B1F;
    --md-sys-color-on-surface: #E6E1E5;
  }
}
```

---

## Touch Target Requirements

All interactive elements must have a minimum tap target of **48×48dp** to meet WCAG 2.5.5 (Target Size):

```scss
// Apply to all interactive elements
button,
a,
[role="button"],
mat-list-item,
.clickable {
  min-height: var(--touch-target-min);
  min-width: var(--touch-target-min);
}
```

The scanner trigger, barcode scan button, and item card actions are especially important to size correctly for gloved or inaccurate touch input.

---

## PWA Checklist

| Criterion | Requirement |
|---|---|
| HTTPS | ✅ Required (Appwrite handles TLS) |
| Web App Manifest | `name`, `short_name`, `start_url`, `display: standalone`, icons |
| Service Worker | Registered, caches shell and assets |
| Offline fallback | App shell loads and RxDB serves data without network |
| Installable | Passes Chrome install eligibility criteria |
| Responsive | Works on all screen sizes ≥ 360px wide |
| Touch targets | All interactive elements ≥ 48×48dp |
| No console errors | Zero errors on page load |
| Fast LCP | Largest Contentful Paint < 3.5s on 4G mobile |
| Maskable icon | 512×512 icon with `"purpose": "maskable"` |

Run `npx lighthouse --view` locally to validate all criteria before each release.
