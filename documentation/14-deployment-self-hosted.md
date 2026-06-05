# Self-Hosted Deployment

This guide covers running HouseHold on your own infrastructure using the official Appwrite Docker stack. Appwrite handles both the backend services and the Angular PWA hosting (via Appwrite Sites), so you need **one stack** — not two.

---

## Should You Use a Dedicated or Shared Appwrite Instance?

**Recommendation: dedicated instance per project.**

| | Shared dev instance | Dedicated per project |
|---|---|---|
| Data isolation | ❌ Projects share the same server | ✅ Complete isolation |
| Schema freedom | ❌ Namespace and collection name collisions | ✅ Own all collection names |
| Edge Function env vars | ❌ Shared namespace, risky key exposure | ✅ Fully isolated |
| Backup simplicity | ❌ Backing up affects all projects | ✅ Back up only what you need |
| Upgrade risk | ❌ Upgrading affects all projects | ✅ Upgrade on your own schedule |
| Overhead | Lower (one stack) | One extra stack (~1–2 GB RAM) |
| **Verdict** | OK for quick local exploration only | **Recommended for HouseHold** |

A dedicated Appwrite instance for HouseHold uses approximately **1.5–2 GB RAM** on a modern VPS. A $6/month VPS (2 GB RAM, 1 vCPU) is sufficient for a household of 2–6 users.

---

## Prerequisites

- A Linux server (Ubuntu 22.04 LTS recommended) or a local machine with Docker
- Docker Engine 24+ and Docker Compose v2+
- A domain name or static IP address
- Ports 80 and 443 open in your firewall

### Install Docker (Ubuntu)

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
newgrp docker
```

---

## Option A: Quick Install (Recommended for First-Time Setup)

Appwrite provides an installer that generates the `docker-compose.yml` and `.env` files interactively:

```bash
docker run -it --rm \
  --publish 20080:20080 \
  --volume /var/run/docker.sock:/var/run/docker.sock \
  --volume "$(pwd)"/appwrite:/usr/src/code/appwrite:rw \
  --entrypoint="install" \
  appwrite/appwrite:1.9.0
```

Open `http://localhost:20080` in your browser and follow the setup wizard. The wizard asks for:
- Your domain / hostname
- SMTP configuration (for auth emails)
- Admin email address

After completing the wizard, the full stack starts automatically.

---

## Option B: Manual Docker Compose (Recommended for Portainer / Production)

### 1. Create a project directory

```bash
mkdir -p /opt/household-appwrite
cd /opt/household-appwrite
```

### 2. Create `.env`

```bash
cat > .env << 'EOF'
# =============================================
# HouseHold — Appwrite Instance Configuration
# =============================================

_APP_ENV=production

# REQUIRED: Set to your server's domain or IP
_APP_DOMAIN=household.yourdomain.com
_APP_DOMAIN_TARGET_CNAME=household.yourdomain.com
_APP_DOMAIN_TARGET_A=YOUR_SERVER_IP

# Appwrite console domain
_APP_CONSOLE_HOSTNAMES=household.yourdomain.com

# Security — CHANGE THESE before first run
_APP_OPENSSL_KEY_V1=your-random-32-char-openssl-key
_APP_EXECUTOR_SECRET=your-random-executor-secret

# Database credentials — CHANGE THESE
_APP_DB_ROOT_PASS=your-strong-root-password
_APP_DB_SCHEMA=appwrite
_APP_DB_USER=appwrite
_APP_DB_PASS=your-strong-db-password

# Redis
_APP_REDIS_HOST=appwrite-redis
_APP_REDIS_PORT=6379

# Database adapter
_APP_DB_ADAPTER=mongodb
_APP_DB_HOST=appwrite-mongodb
_APP_DB_PORT=27017

# Email (required for auth emails — use Resend, Mailgun, or SendGrid)
_APP_SMTP_HOST=smtp.resend.com
_APP_SMTP_PORT=465
_APP_SMTP_SECURE=ssl
_APP_SMTP_USERNAME=resend
_APP_SMTP_PASSWORD=your-smtp-api-key
_APP_SYSTEM_EMAIL_ADDRESS=noreply@yourdomain.com
_APP_SYSTEM_EMAIL_NAME=HouseHold

# Storage
_APP_STORAGE_LIMIT=5368709120       # 5 GB
_APP_STORAGE_PREVIEW_LIMIT=20971520 # 20 MB

# Functions & Sites
_APP_FUNCTIONS_RUNTIMES=node-22.0,python-3.12
_APP_SITES_RUNTIMES=node-22.0,static-1
_APP_EXECUTOR_HOST=http://openruntimes-executor/v1

# Compute limits
_APP_COMPUTE_CPUS=0
_APP_COMPUTE_MEMORY=0
_APP_COMPUTE_SIZE_LIMIT=0
_APP_FUNCTIONS_TIMEOUT=900
_APP_SITES_TIMEOUT=900
_APP_COMPUTE_BUILD_TIMEOUT=900

# Usage stats
_APP_USAGE_STATS=enabled

# Force HTTPS
_APP_OPTIONS_FORCE_HTTPS=enabled
EOF
```

> Generate secure random values with: `openssl rand -hex 16`

### 3. Download `docker-compose.yml`

The official Appwrite compose file is large (~300 lines). Download it directly from Appwrite:

```bash
curl -o docker-compose.yml \
  https://raw.githubusercontent.com/appwrite/appwrite/1.9.0/docker-compose.yml
```

This file includes all required services:
- `appwrite` — main API server
- `appwrite-console` — admin web UI
- `appwrite-realtime` — WebSocket server for live sync
- `mongodb` — primary database (with replica set)
- `redis` — caching and queues
- `traefik` — reverse proxy with automatic TLS
- `openruntimes-executor` — Edge Function and Sites build runner
- Multiple `appwrite-worker-*` services

### 4. Start the Stack

```bash
docker compose up -d
```

Monitor startup (MongoDB initialisation takes ~60 seconds on first run):

```bash
docker compose logs -f appwrite
```

When you see `Appwrite v1.9.0 initialised`, the stack is ready.

---

## Portainer Stack Import

If you manage your server with [Portainer](https://portainer.io):

1. In Portainer, navigate to **Stacks → Add Stack**.
2. Choose **Repository** and enter the Appwrite GitHub repository URL, or choose **Web Editor** and paste the `docker-compose.yml` content.
3. In the **Environment Variables** section, add all variables from the `.env` template above.
4. Click **Deploy the stack**.

Portainer will pull all images and start the services. Monitor container health in the **Containers** view.

### Portainer Stack Update

To upgrade Appwrite:
1. Edit the stack in Portainer.
2. Update the image tags (e.g. `appwrite/appwrite:1.9.0` → `appwrite/appwrite:1.10.0`).
3. Click **Update the stack** — Portainer performs a rolling update.

---

## First-Time Appwrite Setup

After the stack is running:

1. Open `https://household.yourdomain.com/console`.
2. Create your admin account.
3. Create a new **Project** named `household`.
4. Note the **Project ID** — you'll need it for the Angular app environment variables.
5. Create the following resources:

### Database

Create a database named `household_db`. Then create collections matching the data models in [`02-data-models.md`](02-data-models.md):
- `items`
- `locations`
- `garage_sale_events`
- `household`

### Storage

Create a storage bucket named `household_items`:
- Max file size: 20 MB
- Allowed extensions: `jpg`, `jpeg`, `png`, `webp`, `heic`
- Permissions: authenticated users can read/write their own files

### Edge Functions

Deploy each AI agent as an Appwrite Function:
- `ai-vision` (Node.js 22 runtime)
- `ai-valuation` (Node.js 22 runtime)
- `ai-copywriter` (Node.js 22 runtime)
- `ai-receipt` (Node.js 22 runtime)

Set environment variables on each function with the user's AI provider API key.

---

## Deploying the Angular PWA via Appwrite Sites

With a self-hosted Appwrite instance, Appwrite Sites works exactly the same as on Appwrite Cloud. Connect your Git repository and follow the steps in [`13-deployment-appwrite-sites.md`](13-deployment-appwrite-sites.md).

The only difference: set `APPWRITE_ENDPOINT` to your self-hosted domain:
```
APPWRITE_ENDPOINT=https://household.yourdomain.com
```

---

## Backup Strategy

### Automated Backups

Use a cron job to back up MongoDB and the Appwrite volumes:

```bash
# /etc/cron.d/household-backup — runs daily at 2 AM
0 2 * * * root /opt/household-appwrite/backup.sh >> /var/log/household-backup.log 2>&1
```

```bash
#!/bin/bash
# /opt/household-appwrite/backup.sh

BACKUP_DIR="/backups/household/$(date +%Y-%m-%d)"
mkdir -p "$BACKUP_DIR"

# Dump MongoDB
docker exec appwrite-mongodb mongodump \
  -u root -p "$_APP_DB_ROOT_PASS" \
  --authenticationDatabase admin \
  --out /tmp/mongodump

docker cp appwrite-mongodb:/tmp/mongodump "$BACKUP_DIR/mongodb"

# Back up uploads and config volumes
docker run --rm \
  -v appwrite-uploads:/data \
  -v "$BACKUP_DIR":/backup \
  alpine tar czf /backup/uploads.tar.gz /data

# Keep only the last 30 days
find /backups/household -maxdepth 1 -type d -mtime +30 -exec rm -rf {} +
```

### Restore

```bash
# Restore MongoDB
docker cp ./backup/mongodb appwrite-mongodb:/tmp/mongodump
docker exec appwrite-mongodb mongorestore \
  -u root -p "$_APP_DB_ROOT_PASS" \
  --authenticationDatabase admin \
  /tmp/mongodump
```

---

## Upgrade Procedure

```bash
# Pull new images
docker compose pull

# Restart with new images (Appwrite runs migrations automatically on start)
docker compose up -d

# Watch logs for migration completion
docker compose logs -f appwrite | grep -i "migration"
```

Always check the [Appwrite release notes](https://github.com/appwrite/appwrite/releases) before upgrading for breaking changes.

---

## Firewall Configuration

```bash
# Allow HTTP and HTTPS only
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 22/tcp  # SSH
ufw enable
```

Do not expose MongoDB (27017) or Redis (6379) ports to the public internet. They are internal to the Docker network.
