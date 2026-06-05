# Data Models

All collections are defined in both Appwrite (source of truth) and RxDB (local encrypted replica). Field names use `camelCase` in TypeScript; Appwrite attribute names match exactly.

---

## User

Managed by Appwrite Auth. Extended with a household profile document.

```typescript
interface User {
  id: string;               // Appwrite $id
  name: string;
  email: string;
  isOwner: boolean;         // true for the first registered user (household owner)
  joinedAt: string;         // ISO 8601
}
```

> **Note:** There is no role-based access control. The household owner manages invitations. All authenticated users have full read/write access to the household data. See [`07-auth-and-users.md`](07-auth-and-users.md).

---

## Location

Locations form a **self-referencing tree** of unlimited depth. This allows any hierarchy the household needs:

```
Home
├── Ground Floor
│   ├── Kitchen
│   │   └── Pantry Shelf
│   └── Living Room
│       └── TV Cabinet
├── Garage
│   ├── Left Wall Shelving
│   └── Storage Bin A3
Cabin
└── Main Room
```

```typescript
interface Location {
  id: string;
  name: string;
  icon?: string;             // Material icon name, e.g. "garage", "bedroom_parent"
  parentId?: string;         // null = root-level property; set = child location
  description?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;        // Soft-delete tombstone for sync
}
```

**Client-side breadcrumb computation:**
```typescript
function getLocationPath(id: string, allLocations: Location[]): Location[] {
  const map = new Map(allLocations.map(l => [l.id, l]));
  const path: Location[] = [];
  let current = map.get(id);
  while (current) {
    path.unshift(current);
    current = current.parentId ? map.get(current.parentId) : undefined;
  }
  return path;
}
```

> There is no enforced depth limit, but UI components should display a breadcrumb trail and collapse deeply nested paths gracefully.

---

## Item

The core entity. Tracks everything from acquisition to potential resale.

```typescript
type Condition = 'new' | 'like-new' | 'good' | 'fair' | 'poor';

interface Item {
  id: string;
  name: string;
  description?: string;
  notes?: string;

  // Classification
  category?: string;
  tags: string[];            // Free-form tags for flexible filtering
  condition?: Condition;

  // Identity
  manufacturer?: string;
  modelNumber?: string;
  serialNumber?: string;
  barcodeId?: string;        // UPC / EAN from scan
  rfidId?: string;           // NFC/RFID tag identifier
  qrCodeId?: string;         // Generated QR for physical label

  // Location
  locationId?: string;       // Reference to Location.id

  // Media
  images: string[];          // Appwrite Storage file IDs

  // Acquisition
  acquisitionDate?: string;  // ISO 8601 date
  acquisitionPrice?: number; // Original purchase price

  // Valuation
  estimatedCurrentValue?: number;
  estimatedGarageSaleValue?: number;
  valuationConfidenceScore?: number; // 0–1, from AI agent
  lastValuedAt?: string;

  // Garage Sale / Resale
  isForSale: boolean;
  askingPrice?: number;
  saleEventId?: string;      // Reference to GarageSaleEvent.id
  marketplaceSyndicated: boolean;
  syndicatedListings: SyndicatedListing[];

  // Ownership
  ownerId: string;           // Reference to User.id

  // Sync / soft-delete
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;        // Set on delete; RxDB replicates tombstone before purging
}

interface SyndicatedListing {
  platform: 'facebook' | 'ebay' | 'gumtree' | 'nextdoor' | 'other';
  listedAt: string;
  url?: string;
}
```

---

## GarageSaleEvent

Groups items together for a specific sale event (garage sale, estate sale, market stall).

```typescript
type SaleEventStatus = 'draft' | 'active' | 'completed' | 'cancelled';

interface GarageSaleEvent {
  id: string;
  title: string;
  date?: string;             // ISO 8601 date
  status: SaleEventStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}
```

---

## Household (App Configuration)

A single document per instance storing household metadata and settings. There is only ever **one** household record per Appwrite project.

```typescript
interface Household {
  id: string;
  name: string;
  timezone: string;          // IANA timezone string, e.g. "Australia/Sydney"
  currency: string;          // ISO 4217, e.g. "AUD"
  inviteToken?: string;      // Rotating token for generating invite links
  createdAt: string;
  updatedAt: string;
}
```

---

## AI Agent Configuration

User-supplied configuration stored as Appwrite Edge Function environment variables (never in client code).

```typescript
interface AgentConfig {
  agentId: 'vision' | 'valuation' | 'copywriter' | 'receipt';
  provider: 'google-gemini' | 'openai' | 'anthropic';
  modelName: string;         // e.g. "gemini-1.5-pro"
  apiKey: string;            // Stored in Appwrite function env, NOT in DB
  enabled: boolean;
}
```

See [`04-ai-agents.md`](04-ai-agents.md) for agent behaviour details.

---

## RxDB Schema Notes

- All collections include `updatedAt` and `deletedAt` for timestamp-based sync and soft-delete tombstones.
- `deletedAt` is replicated before the document is purged from local storage, allowing other devices to recognise the deletion.
- RxDB schemas are typed with the TypeScript interfaces above to ensure compile-time safety.
- Encryption is applied at the collection level using the RxDB encryption plugin (AES-256).

See [`03-offline-sync.md`](03-offline-sync.md) for replication and conflict resolution details.
