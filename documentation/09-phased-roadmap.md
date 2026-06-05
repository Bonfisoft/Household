# Phased Development Roadmap

Development follows a phased plan ordered by foundational dependencies. Each phase is complete when all TDD tests pass and Lighthouse/Axe audits meet budget.

---

## Phase 1: Project Setup & Foundation

**Goal:** Running skeleton with all tooling wired.

- [ ] Scaffold Angular 21 PWA with `@angular/service-worker`
- [ ] Install and configure Angular Material 3 with M3 colour tokens
- [ ] Configure Vitest (unit) and Playwright (E2E) with device matrix
- [ ] Set up Appwrite project: Auth, Database collections, Storage bucket, initial Edge Functions
- [ ] Initialise RxDB schemas with AES encryption plugin
- [ ] Implement basic Appwrite replication (push/pull) for `items` collection
- [ ] Create `manifest.webmanifest` with icons and PWA metadata
- [ ] Configure mobile-first SCSS breakpoint system in `styles.scss`
- [ ] Set up CI pipeline (GitHub Actions): lint → test → Lighthouse CI

**Done when:** `npm start` serves a skeleton PWA that passes Lighthouse PWA audit at 100%.

---

## Phase 2: Core Entity Management

**Goal:** Full CRUD for Locations and Items with offline support.

- [ ] Implement Appwrite Auth: email/password login, registration, session guard
- [ ] Build first-time setup wizard (household name, timezone, currency)
- [ ] Build Location management: tree view, create/edit/delete, breadcrumb navigation
- [ ] Build Item CRUD: form with all fields, condition picker, tag input
- [ ] Integrate device camera for photo capture and upload to Appwrite Storage
- [ ] Implement `NgOptimizedImage` for all item thumbnails
- [ ] Verify offline-first: add/edit/delete items without network
- [ ] Write Playwright E2E tests for all CRUD flows

**Done when:** A user can manage items and locations fully offline, with changes syncing on reconnect.

---

## Phase 3: Hardware & AI Integration

**Goal:** Every capture method (scan, photo, NFC) works for both finding existing items and creating new ones.

### 3a — Scanning & Identification Infrastructure
- [ ] Build `ScannerComponent` wrapping `html5-qrcode` with camera permission UX
- [ ] Build `ItemIdentificationService` with `IdentificationInput` / `IdentificationResult` types
- [ ] Implement exact RxDB lookup: barcode → `barcodeId`, QR → `id` or `locationId`, NFC → `rfidId`
- [ ] Implement **Find** flow: 1 match → Item Detail; 2+ matches → Disambiguation screen
- [ ] Build **Disambiguation screen**: ranked candidates with thumbnail, name, location breadcrumb, "None of these" fallback
- [ ] Implement **no-match → Create** fallback: Add Item form pre-filled with captured identifier
- [ ] Implement scan-to-filter-location: QR on bin → filter item list by `locationId`
- [ ] Implement NFC find flow (Android): tap tag → `rfidId` lookup → Item Detail
- [ ] Implement "Register NFC Tag" on Item Detail page
- [ ] Build QR label generation (`qrcode` SVG) and print stylesheet

### 3b — AI Agent Infrastructure
- [ ] Deploy 4 Appwrite Edge Functions (Node.js 22): `ai-vision`, `ai-valuation`, `ai-copywriter`, `ai-receipt`
- [ ] Build household Settings → AI Configuration UI (provider, model, API key per agent)
- [ ] Build `AiEstimationService` with generic `callAgent()` and graceful degradation
- [ ] Vitest tests for `AiEstimationService` with mocked Edge Function responses

### 3c — AI Vision (Create + Find)
- [ ] Implement Agent 1 **Create context**: photo → pre-fill Add Item form (name, category, tags, condition, manufacturer, model)
- [ ] Implement Agent 1 **Find context**: photo → `searchTerms[]` → fuzzy RxDB search → Disambiguation or Item Detail
- [ ] Wire Find context into `ItemIdentificationService` (photo path)
- [ ] Add AI result confirmation UX: user can accept or edit each pre-filled field
- [ ] Vitest tests for Vision agent response parser in both contexts

### 3d — Valuation & Receipt
- [ ] Implement Agent 2 (Valuation): "Estimate Value" → value fields + confidence score badge
- [ ] Implement Agent 4 (Receipt Parser): receipt photo → bulk item review screen → create selected items

**Done when:** User can (a) photograph any object to find its record or create a new one, (b) scan any barcode/QR to navigate to the right item instantly, and (c) tap an NFC sticker to see where something is stored.

---

## Phase 4: Garage Sale Staging & Syndication

**Goal:** End-to-end sale preparation workflow.

- [ ] Build **Sale Mode** UI: filtered view of `isForSale` items
- [ ] Build `GarageSaleEvent` management (create, set date, activate)
- [ ] Implement AI Copywriter integration for listing generation
- [ ] Build syndication workflow: clipboard copy, image download, deep links (FB, eBay, Gumtree, Nextdoor)
- [ ] Build bulk syndication queue for multiple items
- [ ] Implement **Kiosk Mode** with PIN lock
- [ ] Track `syndicatedListings` per item with platform badges

**Done when:** User can stage items, generate listings, and post to all major platforms in under 2 minutes per item.

---

## Phase 5: PWA Polish & Performance

**Goal:** Production-quality PWA experience.

- [ ] Finalise `@angular/service-worker` caching strategies (stale-while-revalidate for images, cache-first for shell)
- [ ] Implement PWA install prompt component (`BeforeInstallPromptEvent`)
- [ ] Add offline sync status indicator (persistent bottom bar)
- [ ] Implement Background Sync API for queued changes when app is closed
- [ ] Add IndexedDB quota monitoring and user warning
- [ ] Final Lighthouse audit: all scores meet budget thresholds
- [ ] Final Axe audit: zero WCAG AA violations
- [ ] Write full Playwright test suite across device matrix

**Done when:** Lighthouse PWA score is 100%, performance ≥ 85, accessibility ≥ 95 on all target devices.

---

## Phase 6: Push Notifications

**Goal:** Proactive household value awareness.

- [ ] Implement Web Push via Appwrite Messaging
- [ ] Notification triggers:
  - Item value drops below garage sale threshold (valuation check on schedule)
  - Household total value milestone (e.g. "Your inventory is worth $X")
  - Reminder to list items marked for sale that haven't been syndicated in 7 days
- [ ] Notification preferences per user (opt-in, frequency controls)
- [ ] Service worker `push` event handler for background delivery

---

## Phase 7: Household Reports & Analytics

**Goal:** Insight into household asset value over time.

- [ ] **Value Dashboard**: total estimated value of all items, breakdown by category and location
- [ ] **Depreciation Chart**: line graph of estimated value changes over time per item or category
- [ ] **Acquisition History**: timeline of items added per month
- [ ] **Sale Summary**: revenue from garage sale events, items sold vs listed
- [ ] **Insurance Export**: generate a PDF/CSV report of all items with value for insurance purposes
- [ ] Reports generated client-side from RxDB (no server round-trip needed)

---

## Phase 8: RFID Hardware Pairing

**Goal:** Physical NFC/RFID tag management for power users.

- [ ] NFC tag write support (encode item ID onto blank NFC sticker via Web NFC API)
- [ ] Bulk NFC tag provisioning workflow (write tags for a set of items in sequence)
- [ ] NFC tag management UI: view which items have physical tags, re-assign, invalidate
- [ ] Research and document Bluetooth RFID reader integration options (for users with desktop readers)
- [ ] iOS fallback strategy: QR code label as NFC equivalent

---

## Backlog / Future Considerations

- **Consumables / Pantry Tracker:** Track quantities of consumable items (cleaning supplies, pantry goods) with low-stock alerts
- **Shared Wishlists:** Household members can add items they want; others can see and purchase
- **Guest Read-Only QR Link:** Generate a shareable URL for a temporary read-only view of the sale inventory (no auth required)
- **Home Assistant Integration:** Expose household inventory via a local REST API for smart home automation
- **Multi-Language Support:** i18n via Angular's built-in localisation
