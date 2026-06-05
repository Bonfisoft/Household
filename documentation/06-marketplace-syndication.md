# Marketplace Syndication

Because platforms like Facebook Marketplace and Gumtree strictly limit or prohibit third-party API posting, HouseHold uses a **Frictionless Manual** approach: the app does all the preparation work and the user completes the post in seconds.

---

## The Frictionless Manual Flow

When a user taps **"List on Marketplace"** for an item:

1. The AI Copywriter agent generates a platform-optimised title and description (see [`04-ai-agents.md`](04-ai-agents.md)).
2. The description is **automatically copied to the device clipboard**.
3. The user is prompted to **save item photos to their camera roll** (one tap via the Web Share API or a download button).
4. A **deep link** opens the marketplace's listing creation form — the user just pastes and uploads.
5. The item's `marketplaceSyndicated` flag is set to `true` and a `SyndicatedListing` entry is added.

The entire process takes under 30 seconds.

---

## Web Share API

On supported mobile browsers, the Web Share API provides a native share sheet — the most natural mobile experience:

```typescript
async shareItem(item: Item, listing: GeneratedListing): Promise<void> {
  if (navigator.share) {
    await navigator.share({
      title: listing.title,
      text: listing.description,
      url: `https://yourappwrite.instance/items/${item.id}`,
    });
  } else {
    // Fallback: copy to clipboard
    await navigator.clipboard.writeText(listing.description);
    this.copied.set(true);
  }
}
```

---

## Deep-Link Templates

Each marketplace has a pre-configured deep link that opens its listing form. Where the platform supports URL parameters, fields are pre-populated.

### Facebook Marketplace
Facebook does not support pre-filled listing parameters. The deep link opens the marketplace compose screen:
```
https://www.facebook.com/marketplace/create/item/
```

### eBay
eBay's pre-fill URL supports title and category:
```
https://www.ebay.com.au/sell/listing?title={{encodedTitle}}&category={{categoryId}}
```

### Gumtree (Australia)
```
https://www.gumtree.com.au/p-post-ad.html
```

### Nextdoor
Nextdoor's "For Sale & Free" posts can be reached at:
```
https://nextdoor.com/for_sale_and_free/new/
```

### OzBargain / Facebook Groups
For these platforms, the share sheet (Web Share API) is the primary mechanism — the user selects the destination from their native share options.

---

## Bulk Syndication Queue

When a user is preparing for a garage sale event, they can queue multiple items for syndication:

1. In **Sale Mode**, users select items with a multi-select gesture.
2. Tapping **"Syndicate All"** opens a queue view.
3. Items are processed one at a time — AI generates the listing, user reviews and taps "Post" to open the deep link.
4. After returning to the app, the item is marked as syndicated and the next item in the queue is shown.

This workflow allows a user to list 10–20 items in a single focused session.

---

## Clipboard Management

```typescript
async copyListingToClipboard(description: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(description);
    this.clipboardSuccess.set(true);
    setTimeout(() => this.clipboardSuccess.set(false), 3000);
  } catch {
    // Fallback for browsers that require user activation
    this.showManualCopyDialog.set(true);
  }
}
```

The Clipboard API requires a user gesture (button tap) and HTTPS — both are satisfied in the PWA context.

---

## Image Download for Camera Roll

Since images are stored in Appwrite Storage, the app provides a one-tap "Save Photos" button:

```typescript
async savePhotosToDevice(item: Item): Promise<void> {
  for (const fileId of item.images) {
    const url = appwrite.storage.getFileDownload(BUCKET_ID, fileId);
    const link = document.createElement('a');
    link.href = url.toString();
    link.download = `${item.name}-${fileId}.jpg`;
    link.click();
  }
}
```

On mobile, this triggers the browser's "Save to device" flow, placing images in the camera roll ready for upload to any marketplace.

---

## Syndication Status Tracking

The `syndicatedListings` array on the `Item` model tracks where an item has been listed:

```typescript
interface SyndicatedListing {
  platform: 'facebook' | 'ebay' | 'gumtree' | 'nextdoor' | 'other';
  listedAt: string;   // ISO 8601
  url?: string;       // User can paste the listing URL back for reference
}
```

The item detail page shows a visual indicator for each platform the item has been listed on, and allows the user to mark a listing as sold on a specific platform.
