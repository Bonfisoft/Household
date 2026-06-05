# Deploying HouseHold via Appwrite Sites

Appwrite Sites is a first-class static and SPA hosting feature built directly into Appwrite. Because HouseHold already uses Appwrite as its backend, deploying the Angular PWA through Appwrite Sites means **a single platform handles both the frontend and backend** — no separate web server, CDN, or hosting service required.

---

## How It Works

```
Your Git Repository (GitHub / GitLab / Bitbucket)
        │
        │  Push to main/develop
        ▼
Appwrite Sites Build Pipeline
  └── runs: ng build --configuration production
  └── publishes: dist/household/browser/
        │
        ▼
Appwrite CDN (global edge distribution)
        │
        ├── Serves Angular PWA (static SPA)
        └── Same Appwrite instance handles Auth, DB, Storage, Edge Functions
```

---

## Prerequisites

- An Appwrite instance (self-hosted or Appwrite Cloud). See [`14-deployment-self-hosted.md`](14-deployment-self-hosted.md) for self-hosted setup.
- Your HouseHold repository hosted on GitHub, GitLab, or Bitbucket.
- Appwrite project created and configured (collections, storage bucket, Edge Functions deployed).

---

## Step 1: Connect Your Repository to Appwrite

1. Log into your Appwrite Console (`http://your-appwrite-instance/console`).
2. Select your **HouseHold project**.
3. In the left sidebar, click **Sites**.
4. Click **Create Site**.
5. Choose **Connect Git Repository**.
6. Authenticate with GitHub (or GitLab/Bitbucket).
7. Select the `bonfisoft.household` repository.

---

## Step 2: Configure the Build

In the Appwrite Sites build configuration:

| Setting | Value |
|---|---|
| **Framework** | Angular |
| **Branch** | `main` (or `develop` for preview deployments) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist/household/browser` |
| **Install Command** | `npm install` |
| **Node Version** | 20 |

> **Important:** The output directory is `dist/household/browser` — not `dist/household`. The `browser/` subdirectory contains the client-side static assets. The `server/` subdirectory is for SSR and is not used by Appwrite Sites static hosting.

---

## Step 3: Configure Environment Variables

HouseHold needs to know which Appwrite project to connect to. Environment variables are set in the Appwrite Sites build settings and injected at build time.

In the Appwrite Sites **Environment Variables** section, add:

| Variable | Value | Notes |
|---|---|---|
| `APPWRITE_ENDPOINT` | `https://your-appwrite-instance` | Your Appwrite API URL |
| `APPWRITE_PROJECT_ID` | `household_prod` | Your Appwrite project ID |
| `APPWRITE_DATABASE_ID` | `household_db` | Your database ID |
| `APPWRITE_STORAGE_BUCKET_ID` | `household_items` | Your storage bucket ID |

> **Note:** These variables are embedded at build time via `environment.prod.ts`. They are **not secret** — they are the same values that any user of your app would send with API requests. Appwrite's security model is based on server-side permissions, not secret client keys.

In `src/environments/environment.prod.ts`:
```typescript
export const environment = {
  production: true,
  appwrite: {
    endpoint: process.env['APPWRITE_ENDPOINT'] ?? '',
    projectId: process.env['APPWRITE_PROJECT_ID'] ?? '',
    databaseId: process.env['APPWRITE_DATABASE_ID'] ?? '',
    storageBucketId: process.env['APPWRITE_STORAGE_BUCKET_ID'] ?? '',
  }
};
```

---

## Step 4: Configure SPA Routing

Angular uses client-side routing. To prevent 404 errors when a user navigates directly to a deep link (e.g. `/items/abc123`), configure Appwrite Sites to redirect all routes to `index.html`.

In the Appwrite Sites **Routing** section:
- Set a **Custom 404 page** to `index.html`

Or via the Appwrite Sites `appwrite.json` configuration file at the repository root:

```json
{
  "sites": [
    {
      "siteId": "household-pwa",
      "name": "HouseHold",
      "framework": "angular",
      "buildCommand": "npm run build",
      "outputDirectory": "dist/household/browser",
      "installCommand": "npm install",
      "fallbackFile": "index.html"
    }
  ]
}
```

---

## Step 5: Configure a Custom Domain (Optional)

1. In Appwrite Sites, navigate to your site → **Domains**.
2. Click **Add Domain**.
3. Enter your custom domain (e.g. `household.yourdomain.com`).
4. Add the CNAME record shown by Appwrite to your DNS provider.
5. Appwrite automatically provisions a **Let's Encrypt TLS certificate** — HTTPS is handled for you.

> HTTPS is required for the PWA service worker and camera/NFC APIs to function.

---

## Step 6: Deploy

Push to your configured branch:

```bash
git push origin main
```

Appwrite Sites automatically triggers a build. Monitor progress in **Sites → Deployments**. A typical build takes 60–90 seconds.

On success, your app is live at:
- `https://<site-id>.appwrite.network` (default Appwrite subdomain)
- `https://household.yourdomain.com` (if custom domain configured)

---

## Preview Deployments

Appwrite Sites creates a unique preview URL for every deployment. Use this to:

- Share a build with collaborators before merging
- Test a specific commit without affecting the live site
- Run Playwright E2E tests against the preview URL in CI

---

## Continuous Deployment

Every push to `main` triggers a production deployment. Every push to `develop` triggers a preview deployment. This is configured automatically via the Git integration.

To trigger a manual redeploy (e.g. after updating environment variables), click **Redeploy** on the latest deployment in the Appwrite Sites console.

---

## Appwrite Cloud vs Self-Hosted

| | Appwrite Cloud | Self-Hosted |
|---|---|---|
| Setup time | Minutes | 30–60 minutes |
| Cost | Free tier available; paid for scale | Infrastructure cost only |
| Data sovereignty | Appwrite's servers | Your server |
| GDPR / compliance | Appwrite's DPA | Your responsibility |
| Maintenance | Managed | You manage upgrades |
| **Recommended for** | Getting started, small households | Production, privacy-conscious |

For self-hosted deployment with Portainer and Docker Compose, see [`14-deployment-self-hosted.md`](14-deployment-self-hosted.md).
