# Hardware Scanning & Physical Labels

HouseHold integrates with device hardware to make item identification and location tracking physical and tangible — scanning a bin reveals its contents, and printing a QR label ties a physical object to its digital record.

---

## Two Modes: Create vs Find

Every capture method — barcode scan, QR scan, photo, or NFC tap — works in **two distinct modes**:

| Mode | When used | What happens |
|---|---|---|
| **Find** | Item already exists in the household inventory | Navigates to the item detail page showing location, photos, value, history |
| **Create** | Item is new — not yet in the inventory | Opens the Add Item form pre-filled with whatever data was captured |

The entry point for both modes is a single **"Scan / Find"** action accessible from the bottom nav and from the Add Item form. The `ItemIdentificationService` (see [`01-architecture.md`](01-architecture.md)) handles the decision logic transparently — the user never needs to choose which mode they're in.

### Unified Flow

```
User taps "Scan / Find"
        │
        ├── Barcode / QR scan ──►
        ├── NFC tap           ──►  ItemIdentificationService
        └── Photo capture     ──►
                                          │
                        ┌─────────────────┴──────────────────┐
                        │                                    │
                   RxDB exact lookup                   AI Vision Agent
              (barcodeId / qrCodeId /            (when no exact ID match;
               rfidId / locationId)           returns ranked name/tag terms)
                        │                                    │
                        └──────────────┬─────────────────────┘
                                       │
                          ┌────────────┴────────────┐
                          │                         │
                    1 match found              0 or 2+ matches
                          │                         │
                   Item Detail page         Disambiguation screen
                  (location, value,         (ranked list of candidates,
                   photos, history)          user selects or dismisses)
                                                     │
                                             No match at all
                                                     │
                                          "Add Item" form
                                     (pre-filled from scan data
                                      or AI Vision output)
```

---

## ItemIdentificationService

A single Angular service that accepts any input type and resolves to either a matched item or a creation payload:

```typescript
type IdentificationInput =
  | { type: 'barcode'; value: string }
  | { type: 'qr'; value: string }
  | { type: 'nfc'; uid: string }
  | { type: 'photo'; base64: string };

type IdentificationResult =
  | { outcome: 'found'; item: Item }
  | { outcome: 'multiple'; candidates: Item[] }
  | { outcome: 'not-found'; prefill: Partial<Item> };

@Injectable({ providedIn: 'root' })
export class ItemIdentificationService {
  async identify(input: IdentificationInput): Promise<IdentificationResult> {
    // 1. Try exact RxDB lookup first (fast, offline)
    const exact = await this.exactLookup(input);
    if (exact.length === 1) return { outcome: 'found', item: exact[0] };
    if (exact.length > 1) return { outcome: 'multiple', candidates: exact };

    // 2. Fall back to AI Vision for photo inputs, or return prefill for code inputs
    if (input.type === 'photo') {
      const aiResult = await this.aiService.callVisionAgent(input.base64, 'find');
      const fuzzy = await this.fuzzySearch(aiResult.searchTerms);
      if (fuzzy.length === 1) return { outcome: 'found', item: fuzzy[0] };
      if (fuzzy.length > 1) return { outcome: 'multiple', candidates: fuzzy };
      return { outcome: 'not-found', prefill: aiResult.prefill };
    }

    return { outcome: 'not-found', prefill: this.buildPrefill(input) };
  }
}
```

---

## ScannerComponent

A reusable `ScannerComponent` wraps the [`html5-qrcode`](https://github.com/mebjas/html5-qrcode) library to provide camera-based scanning of barcodes and QR codes.

```typescript
@Component({
  selector: 'app-scanner',
  standalone: true,
  template: `
    <div id="scanner-container"></div>
    @if (error()) {
      <p class="scanner-error">{{ error() }}</p>
    }
  `,
})
export class ScannerComponent implements OnInit, OnDestroy {
  readonly scanned = output<string>();
  readonly error = signal<string | null>(null);

  private scanner!: Html5Qrcode;

  ngOnInit(): void {
    this.scanner = new Html5Qrcode('scanner-container');
    this.scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decodedText) => this.scanned.emit(decodedText),
      undefined
    ).catch(err => this.error.set('Camera access denied. Please grant permission in browser settings.'));
  }

  ngOnDestroy(): void {
    this.scanner?.stop();
  }
}
```

### Supported Formats

`html5-qrcode` supports: QR Code, Data Matrix, Aztec, Code 128, Code 39, EAN-13, EAN-8, UPC-A, UPC-E, ITF, RSS-14.

---

## Scanning Workflows

All workflows route through `ItemIdentificationService`. The user always taps the same **"Scan / Find"** button regardless of what they want to do.

---

### Barcode Scan (Find or Create)

**Find:**
1. Camera decodes a product barcode (EAN-13, UPC-A, Code 128, etc.).
2. `ItemIdentificationService` queries RxDB for `items` where `barcodeId === scannedValue`.
3. **1 match** → navigate to Item Detail (shows location, photos, value, purchase history).
4. **Multiple matches** → Disambiguation screen (rare; possible if same product owned twice).
5. **No match** → Add Item form opens with `barcodeId` pre-filled; optionally queries Open Product Data API to pre-fill name/manufacturer.

**Create:**
Same as "no match" path above. The user photographs or scans a new purchase; the barcode seeds the item record.

---

### QR Code Scan (Find Item, Find Location, or Create)

**Find item by QR:**
1. User scans a QR label printed by HouseHold (affixed to the physical item).
2. QR encodes the item's `id` directly.
3. `ItemIdentificationService` queries RxDB by `id` → navigates to Item Detail instantly (always 1 match).

**Find items in a location by QR:**
1. User scans a QR label affixed to a storage bin, shelf, or room sign.
2. QR encodes the location's `id`.
3. App filters item list to show all items where `locationId === scannedLocationId`.
4. User can see everything stored in that bin/shelf without remembering what's there.

**Create via QR:**
- If the scanned QR is not a HouseHold ID (e.g. a product QR from packaging), treated as a barcode lookup → falls through to Add Item form.

---

### Photo (Visual Find or Visual Create)

This is the most powerful mode. The user **never needs a physical label** — a photo of the object is enough to either find or create the record.

**Visual Find:**
1. User taps "Scan / Find" → selects "Take Photo" or picks from gallery.
2. `ItemIdentificationService` sends the image to **Agent 1 (Vision Tagger)** with `context: 'find'`.
3. Agent returns ranked search terms: `{ searchTerms: ['Nikon FM2', 'film camera', 'SLR'], prefill: {...} }`.
4. Service performs a fuzzy search against RxDB item names, categories, and tags.
5. **1 confident match** → navigate to Item Detail.
6. **Multiple candidates** → Disambiguation screen with item photos side-by-side for the user to confirm.
7. **No match** → falls through to Visual Create.

**Visual Create:**
1. Same photo is reused — Agent 1 output includes `prefill` payload with name, category, tags, condition, manufacturer, model number (if visible).
2. Add Item form opens pre-filled. User reviews AI suggestions, corrects any errors, saves.
3. The captured photo is automatically attached to the new item.

---

### NFC / RFID Tap (Find or Create — Android only)

**Find:**
1. User taps phone to an NFC sticker attached to a physical item.
2. `ItemIdentificationService` reads the NFC UID via Web NFC API.
3. Queries RxDB for `items` where `rfidId === nfcUid`.
4. **Match** → navigate to Item Detail.
5. **No match** → Add Item form with `rfidId` pre-filled (user may be scanning an unregistered tag).

**Create / Register tag:**
1. User opens an existing Item Detail page.
2. Taps "Register NFC Tag" → app reads the next NFC tap and writes the UID to `item.rfidId`.
3. Future taps of that sticker will find this item instantly.

**iOS fallback:** Web NFC is not available on iOS Safari. iOS users use QR code labels for the same workflow.

---

### Disambiguation Screen

When `ItemIdentificationService` returns `outcome: 'multiple'`, the Disambiguation screen shows:

- A ranked list of candidate items (most likely match first)
- Each candidate shows: thumbnail, name, location breadcrumb, condition
- User taps the correct item → navigates to Item Detail
- "None of these" button → falls through to Add Item form (pre-filled)

This screen is also reachable from search results when a text search returns ambiguous results.

---

## QR Code Label Generation

The app can generate printable QR code labels for any Item or Location. Labels include:

- QR code encoding the item/location ID
- Item name or location name as human-readable text
- Optional: condition badge, asking price (for garage sale mode)

**Implementation:** Use [`qrcode`](https://www.npmjs.com/package/qrcode) to generate SVG/canvas QR codes client-side, then use `window.print()` with a dedicated `@media print` stylesheet for label-sized output.

```typescript
async generateQrLabel(item: Item): Promise<void> {
  const svg = await QRCode.toString(item.id, { type: 'svg' });
  this.printLabel.set({ svg, name: item.name, price: item.askingPrice });
  window.print();
}
```

A `PrintLabelComponent` renders a clean, printer-friendly label layout hidden from the regular UI via CSS.

---

## Camera Permission UX

On first use of the scanner, the browser will request camera access. The app handles this gracefully:

1. **Before requesting:** Show an explanation modal ("We need camera access to scan barcodes. Your camera is never recorded or uploaded.")
2. **If denied:** Show a persistent in-app message with instructions for re-enabling permission in browser settings.
3. **PWA install prompt:** Tie the PWA install prompt to first scanner use — once installed, camera permissions persist and are not re-requested every session.

---

## RFID / NFC Support

### Current Status

The [Web NFC API](https://developer.mozilla.org/en-US/docs/Web/API/Web_NFC_API) is available on Android Chrome (not iOS Safari). It allows reading/writing NFC tags without a native app.

### Feasibility

| Platform | NFC Web Support | Notes |
|---|---|---|
| Android Chrome | ✅ Available | Requires HTTPS + user gesture |
| iOS Safari | ❌ Not available | No Web NFC API support |
| Desktop | ❌ Not available | No relevant hardware |

### Implementation (Android)

```typescript
async readNfcTag(): Promise<string | null> {
  if (!('NDEFReader' in window)) {
    this.nfcUnavailable.set(true);
    return null;
  }

  const reader = new (window as any).NDEFReader();
  await reader.scan();

  return new Promise((resolve) => {
    reader.addEventListener('reading', ({ message }: any) => {
      for (const record of message.records) {
        if (record.recordType === 'text') {
          resolve(new TextDecoder().decode(record.data));
        }
      }
    });
  });
}
```

### Recommendation

- Store the RFID/NFC tag UID in the `rfidId` field on the `Item` record.
- Use QR codes as the primary scanning method (universal support).
- Use NFC as an **enhancement** for Android users who attach NFC stickers to high-value items.
- iOS users without Web NFC can still use QR code labels for the same workflow.
