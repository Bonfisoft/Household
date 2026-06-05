# Authentication & Users

HouseHold uses Appwrite Auth for all authentication. The model is intentionally simple: there is no role-based access control. All authenticated household members have full access to the household data.

---

## User Model

```
First registered user → Household Owner (can invite others, manage settings)
Subsequent users      → Household Members (full read/write access)
```

There are no viewer-only roles or permission gates beyond authentication. The household is a trusted family/shared-living environment.

---

## Authentication Methods

Appwrite supports multiple auth providers. HouseHold supports:

| Method | Notes |
|---|---|
| Email / Password | Default. Required for offline key derivation. |
| Google OAuth | Optional, configurable in Appwrite console |
| Apple OAuth | Optional, recommended for iOS PWA users |
| Magic URL | Passwordless email link login |
| Phone OTP | SMS one-time password via configured provider |

OAuth providers are configured in the Appwrite console and do not require code changes.

---

## First-User Setup (Household Owner)

When the application is accessed for the first time (no users exist in the Appwrite project):

1. A setup wizard runs, creating the first user account.
2. The first user is automatically designated as the **Household Owner** (`isOwner: true` in the user profile).
3. The owner completes household configuration: name, timezone, currency.
4. A shareable invite link is generated.

Subsequent visits go directly to the login screen.

---

## Household Invite Flow

The owner can invite others to join the household via a shareable link:

1. Owner navigates to **Settings → Members → Invite**.
2. App calls Appwrite to generate (or rotate) an `inviteToken` on the `Household` document.
3. The app constructs a link: `https://your-instance.com/join?token=<inviteToken>`
4. Owner shares the link via any messaging app (SMS, WhatsApp, email).
5. Recipient opens the link, registers or logs in, and is automatically associated with the household.
6. Owner can revoke access by removing the user from the Appwrite project's team or rotating the invite token.

```typescript
async generateInviteLink(): Promise<string> {
  const token = crypto.randomUUID();
  await appwrite.databases.updateDocument(DB_ID, HOUSEHOLD_COLLECTION, HOUSEHOLD_ID, {
    inviteToken: token,
  });
  return `${window.location.origin}/join?token=${token}`;
}
```

---

## Session Management

- Sessions are managed by Appwrite and stored as HTTP-only cookies (or JWT tokens for native flows).
- The Angular app checks for an active session on startup; if none exists, it redirects to `/login`.
- An Angular route guard (`AuthGuard`) protects all routes except `/login` and `/join`.

```typescript
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = await auth.getCurrentSession();
  return session ? true : router.createUrlTree(['/login']);
};
```

---

## Encryption Key Derivation

RxDB's local database encryption key is derived from the user's session token to ensure local data is tied to the authenticated user:

```typescript
async deriveEncryptionKey(sessionToken: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(sessionToken),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: encoder.encode('household-rxdb'), iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}
```

This key is held in memory only for the duration of the session. Logging out clears the key, making local data inaccessible without re-authentication.

---

## Kiosk / Garage Sale Mode

For garage sales, users can enter **Kiosk Mode** — a locked-down view showing only items marked for sale:

- Accessed via **Settings → Garage Sale Mode → Enable Kiosk**.
- A 4-digit PIN is set to exit kiosk mode.
- While in kiosk mode, the app shows only the sale item list with prices — no editing, no settings access.
- Useful for leaving a tablet out during a sale for customers to browse.

```typescript
readonly kioskMode = signal(false);
readonly kioskPin = signal<string | null>(null);

enterKioskMode(pin: string): void {
  this.kioskPin.set(pin);
  this.kioskMode.set(true);
}

exitKioskMode(enteredPin: string): boolean {
  if (enteredPin === this.kioskPin()) {
    this.kioskMode.set(false);
    return true;
  }
  return false;
}
```

---

## Multi-User Sync

Multiple household members can be logged in on different devices simultaneously. Changes made on one device are replicated to all others via RxDB's Appwrite Realtime integration. See [`03-offline-sync.md`](03-offline-sync.md) for sync details.
