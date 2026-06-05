# Testing Strategy

HouseHold follows strict **Test-Driven Development (TDD)**. All non-trivial logic must have tests written before implementation. The test suite covers unit logic, E2E user flows, accessibility, and performance.

---

## TDD Cycle

Every feature follows the Red → Green → Refactor cycle:

1. **Red** — Write a failing test that describes the desired behaviour
2. **Green** — Write the minimal code to make the test pass
3. **Refactor** — Clean up without breaking the test

PRs without corresponding tests will not be merged. See [`CONTRIBUTING.md`](../CONTRIBUTING.md).

---

## Unit Tests — Vitest

Vitest is the unit testing framework. It runs in a Node/jsdom environment with no browser required.

### Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 80,
        branches: 75,
        functions: 80,
        lines: 80,
      },
    },
  },
});
```

### What to Unit Test

| Target | Strategy |
|---|---|
| Services (`DatabaseService`, `AiEstimationService`, `SyncService`) | Mock RxDB and Appwrite SDK; test return values and Signal state |
| Computed Signals | Test that `computed()` values update correctly when inputs change |
| Conflict resolution logic | Test LWW handler with various timestamp combinations |
| Location breadcrumb helper | Test `getLocationPath()` with nested and flat hierarchies |
| AI response parsers | Test edge cases: empty response, malformed JSON, partial data |
| Encryption key derivation | Verify deterministic output for same input |

### Example

```typescript
describe('getLocationPath', () => {
  const locations: Location[] = [
    { id: '1', name: 'Home', parentId: undefined },
    { id: '2', name: 'Garage', parentId: '1' },
    { id: '3', name: 'Left Shelf', parentId: '2' },
  ];

  it('returns full path for deeply nested location', () => {
    const path = getLocationPath('3', locations);
    expect(path.map(l => l.name)).toEqual(['Home', 'Garage', 'Left Shelf']);
  });

  it('returns single item for root location', () => {
    const path = getLocationPath('1', locations);
    expect(path.map(l => l.name)).toEqual(['Home']);
  });
});
```

---

## E2E Tests — Playwright

Playwright covers critical real-world user flows across a device matrix.

### Device Matrix

```typescript
// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  projects: [
    { name: 'Pixel 7',    use: { ...devices['Pixel 7'] } },
    { name: 'iPhone 15',  use: { ...devices['iPhone 15'] } },
    { name: 'iPad Pro',   use: { ...devices['iPad Pro 11'] } },
    { name: 'Desktop',    use: { ...devices['Desktop Chrome'] } },
  ],
});
```

### Critical Flows to Cover

| Flow | Description |
|---|---|
| Onboarding | First-time setup: create account, configure household, generate invite link |
| Add item (online) | Take photo → AI tags item → save → verify in list |
| Add item (offline) | Disable network → add item → re-enable → verify sync completes |
| Scan barcode | Open scanner → scan a code → verify item lookup or pre-fill |
| Garage sale staging | Mark item for sale → generate listing → copy description |
| Location hierarchy | Create nested locations → assign item → verify breadcrumb |
| Kiosk mode | Enable kiosk → verify only sale items visible → exit with PIN |
| PWA install | Trigger install prompt → verify app installs and launches standalone |

### Offline Simulation

```typescript
test('adds item offline and syncs when back online', async ({ page, context }) => {
  await page.goto('/items/new');

  // Go offline
  await context.setOffline(true);

  await page.fill('[data-testid="item-name"]', 'Test Lamp');
  await page.click('[data-testid="save-item"]');

  // Verify offline indicator
  await expect(page.locator('[data-testid="sync-status"]')).toContainText('Offline');

  // Come back online
  await context.setOffline(false);

  // Wait for sync
  await expect(page.locator('[data-testid="sync-status"]')).toContainText('Synced', { timeout: 10000 });
});
```

---

## Accessibility — axe-core/playwright

All Playwright tests include `@axe-core/playwright` assertions to enforce **WCAG 2.1 AA** compliance.

```typescript
import AxeBuilder from '@axe-core/playwright';

test('item list page has no accessibility violations', async ({ page }) => {
  await page.goto('/items');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});
```

Key requirements:
- All interactive elements have accessible labels
- Colour contrast meets AA ratios (4.5:1 for normal text, 3:1 for large text)
- Touch targets are at least 48×48dp
- Focus management works correctly for scanner modal and dialogs
- Screen reader flow is logical (landmark regions, heading hierarchy)

---

## Performance — Lighthouse CI

Lighthouse CI runs in the CI pipeline on every push to `develop`.

### Budget Configuration

```json
{
  "ci": {
    "assert": {
      "assertions": {
        "categories:performance": ["error", { "minScore": 0.85 }],
        "categories:accessibility": ["error", { "minScore": 0.95 }],
        "categories:best-practices": ["error", { "minScore": 0.9 }],
        "categories:pwa": ["error", { "minScore": 1.0 }],
        "first-contentful-paint": ["error", { "maxNumericValue": 2000 }],
        "largest-contentful-paint": ["error", { "maxNumericValue": 3500 }],
        "total-blocking-time": ["error", { "maxNumericValue": 300 }],
        "cumulative-layout-shift": ["error", { "maxNumericValue": 0.1 }]
      }
    }
  }
}
```

### Running Locally

```bash
npm run build
npx lighthouse-ci autorun
```

---

## Coverage Report

Coverage is generated by Vitest and reported in CI:

```bash
npm test -- --coverage
```

Coverage gates (80% statements/functions/lines, 75% branches) are enforced — builds fail if thresholds are not met.
