# Suggested Features & Future Enhancements

This document captures feature ideas that extend the core HouseHold experience. Items here are **not yet committed to the roadmap** — they represent opportunities for contribution or future phases.

---

## Household Dashboard

A visual overview of the household's asset situation on the home screen:

- **Total estimated value** of all inventory
- **Value by category** (e.g. Electronics: $3,200 | Furniture: $1,800 | Tools: $600)
- **Value by location** (e.g. Garage: $4,100 | Master Bedroom: $2,300)
- **Items for sale**: count and total asking price
- **Recently added**: last 5 items
- **Recently valued**: items whose estimated value was updated in the last 7 days

All data served from RxDB locally — no network required for the dashboard.

---

## Item Depreciation Graph

A per-item or per-category graph showing estimated value over time:

- Requires storing historical valuation snapshots (new `ValuationHistory` collection)
- Line chart rendered with a lightweight library (e.g. Chart.js, or a custom SVG component)
- Useful for insurance purposes and sale timing decisions
- Export as PNG or include in the insurance report

---

## Consumables / Pantry Tracker

Extend HouseHold to track consumable items with quantities:

- Add `isConsumable: boolean` and `quantity: number` fields to `Item`
- Low-stock threshold per item (e.g. "Alert when pasta < 2")
- Quick-decrement button (tap to use one unit)
- Shopping list generated from low-stock items
- Barcode scan auto-identifies grocery products via UPC database (Open Food Facts API)

This turns HouseHold into a combined home inventory + pantry management tool.

---

## Insurance Export

Generate a comprehensive PDF or CSV report suitable for home/contents insurance:

- All items with: name, description, condition, acquisition date, acquisition price, current estimated value, photos
- Grouped by location or category
- Total replacement value summary
- PDF generation client-side using `jsPDF` or via an Appwrite Edge Function

Particularly valuable after a household event (move, renovation, purchase) or annually for insurance renewal.

---

## Guest Read-Only QR Link

Generate a time-limited, unauthenticated read-only URL for a garage sale or estate sale event:

- Scoped to a specific `GarageSaleEvent` — only shows items in that event
- Shows item name, photo, asking price, and description
- No login required — accessible to potential buyers via a shared QR code at the sale
- Expires after the event date passes

Implemented as an Appwrite Edge Function that serves a static HTML snapshot of the sale items.

---

## Push Notifications for Price Drops

- User sets a "watch" on an item category (e.g. "Vintage cameras")
- The Valuation Agent periodically re-estimates watched items
- If estimated value drops significantly (e.g. >15%), a push notification is sent: "Your Nikon FM2 may have dropped in value — consider listing it soon"
- Implemented via Web Push API + Appwrite Messaging

---

## Home Screen Widget / Quick-Add Shortcut

- Android: Home screen widget showing total inventory value (via Web Share Target API)
- iOS: Siri Shortcut to open the "Add Item" screen directly
- Both platforms: App shortcuts in the manifest (`shortcuts` array) for "Add Item" and "Scan"

---

## Shared Wishlists

- Household members can add items to a shared wishlist (things they want to acquire)
- Other members can see the list and mark items as "I'll get this"
- Prevents duplicate purchases
- Links to marketplace searches to find second-hand options

---

## Home Assistant Integration

Expose a local REST API (served by an Appwrite Edge Function) compatible with the Home Assistant REST integration:

- List all items as Home Assistant entities
- Trigger automations based on household value milestones
- Example: "When garage sale event is Active, turn on 'Open' sign smart switch"

---

## Multi-Language / Localisation

Angular's built-in i18n (`@angular/localize`) can be added with relatively low effort:

- Extract all user-facing strings to translation files
- Initial languages: English (en-AU), Spanish (es), French (fr), German (de)
- Currency and date formatting via Angular's `CurrencyPipe` and `DatePipe` (already locale-aware)
- Community-contributed translations via a `translations/` folder in the repo

---

## Barcode Product Lookup (Open Food Facts / Open Product Data)

When a barcode is scanned and no existing item is found in the database:

- Query the [Open Food Facts API](https://world.openfoodfacts.org/) (for food/grocery items)
- Query the [Open Product Data / Barcodelookup](https://www.barcodelookup.com/) API for general consumer products
- Pre-fill item name, category, manufacturer, and description from the public product database
- Reduces AI agent calls for common grocery and consumer product items

---

## Contribution Opportunity

If you want to contribute one of these features, open a Feature Request issue on GitHub, reference this document, and discuss the approach before starting implementation. See [`CONTRIBUTING.md`](../CONTRIBUTING.md) for guidelines.
