# Offline-First & Data Sync

HouseHold is designed to be **fully functional without an internet connection**. Data is stored locally in an encrypted IndexedDB database (managed by RxDB) and synchronised with Appwrite when connectivity is restored.

---

## Local Database: RxDB

RxDB manages all local data storage. The Angular UI **never** queries Appwrite directly for item data — it reads exclusively from RxDB.

### Initialisation

RxDB is initialised after Angular's `afterNextRender()` to avoid SSR conflicts:

```typescript
@Injectable({ providedIn: 'root' })
export class DatabaseService {
  private db!: RxDatabase;

  async init(encryptionKey: string): Promise<void> {
    this.db = await createRxDatabase({
      name: 'household_db',
      storage: getRxStorageDexie(),
      password: encryptionKey,
    });

    await this.db.addCollections({
      items: { schema: itemSchema },
      locations: { schema: locationSchema },
      events: { schema: garageSaleEventSchema },
    });
  }
}
```

### Encryption

All collections are encrypted with AES-256 using the RxDB encryption plugin. The encryption key is derived from the user's Appwrite session token — it is **never stored** in the app or transmitted separately.

```typescript
import { wrappedKeyEncryptionCryptoJsStorage } from 'rxdb/plugins/encryption-crypto-js';

const encryptedStorage = wrappedKeyEncryptionCryptoJsStorage({
  storage: getRxStorageDexie(),
});
```

> **Security note:** If a device is lost or stolen, local data cannot be read without the user's credentials because the encryption key is session-derived. Clearing the session invalidates local data access.

---

## Sync Mechanism: RxDB ↔ Appwrite

Synchronisation is bidirectional and automatic when online.

### Push: Local → Appwrite

```typescript
const replicationState = replicateRxCollection({
  collection: db.collections.items,
  replicationIdentifier: 'household-items-sync',
  push: {
    handler: async (docs) => {
      for (const doc of docs) {
        if (doc.deletedAt) {
          await appwrite.databases.deleteDocument(...);
        } else {
          await appwrite.databases.upsertDocument(...);
        }
      }
      return [];
    },
  },
  pull: { ... },
});
```

### Pull: Appwrite Realtime → Local

```typescript
pull: {
  handler: async (lastCheckpoint, batchSize) => {
    const response = await appwrite.databases.listDocuments(
      DATABASE_ID,
      ITEMS_COLLECTION_ID,
      [Query.greaterThan('updatedAt', lastCheckpoint?.updatedAt ?? '')]
    );
    return {
      documents: response.documents,
      checkpoint: { updatedAt: response.documents.at(-1)?.updatedAt },
    };
  },
  stream$: appwrite.client.subscribe('databases.*.collections.*.documents', event => {
    replicationState.reSync();
  }),
}
```

---

## Conflict Resolution

HouseHold uses **Last-Write-Wins (LWW)** based on `updatedAt` timestamp. The document with the most recent `updatedAt` wins.

```typescript
conflictHandler: async (input) => {
  const realMaster = input.realMasterState;
  const fork = input.newDocumentState;
  return {
    isEqual: false,
    documentData: realMaster.updatedAt > fork.updatedAt
      ? realMaster
      : fork,
  };
}
```

### Future: Conflict UI

For fields where LWW is insufficient (e.g. two users editing item description simultaneously), a future enhancement will surface a conflict resolution modal showing the two versions side-by-side. For now, LWW is acceptable for a household context.

---

## Soft-Delete Tombstones

Documents are never hard-deleted locally until the tombstone has been replicated to Appwrite. This ensures all devices learn about deletions.

```typescript
async deleteItem(id: string): Promise<void> {
  const doc = await db.collections.items.findOne(id).exec();
  await doc.patch({ deletedAt: new Date().toISOString() });
  // RxDB replication will push the tombstone, then purge locally
}
```

---

## Sync Status UI

The Angular UI exposes a sync status signal that components can react to:

```typescript
readonly syncStatus = signal<'online' | 'offline' | 'syncing' | 'error'>('offline');
```

A persistent status bar at the bottom of the shell displays:
- 🟢 **Synced** — all changes uploaded
- 🔵 **Syncing…** — push/pull in progress
- 🟡 **Offline — Changes saved locally** — no connection, queued changes exist
- 🔴 **Sync error** — tap to retry

---

## PWA Background Sync (Fallback)

If the app is closed while offline with pending changes, the [Background Sync API](https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API) is used as a fallback to trigger a sync when the browser regains connectivity, even if the app tab is not open.

```typescript
// In service worker
self.addEventListener('sync', (event) => {
  if (event.tag === 'household-sync') {
    event.waitUntil(triggerRxDBSync());
  }
});
```

---

## IndexedDB Quota Management

Browsers enforce storage quotas on IndexedDB. For large households with many images, the following strategies apply:

- **Images** are stored as Appwrite Storage URLs, not as blobs in IndexedDB. Only metadata is local.
- The app periodically checks `navigator.storage.estimate()` and warns the user if usage exceeds 80% of the available quota.
- Old soft-deleted tombstones are purged from RxDB after 30 days (configurable).

```typescript
async checkStorageQuota(): Promise<void> {
  const estimate = await navigator.storage.estimate();
  const usagePercent = (estimate.usage! / estimate.quota!) * 100;
  if (usagePercent > 80) {
    this.storageWarning.set(true);
  }
}
```
