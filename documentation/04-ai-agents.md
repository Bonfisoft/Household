# AI Agents

HouseHold uses a multi-agent AI system to automate item cataloguing, valuation, listing generation, and receipt parsing. All agents run as **Appwrite Edge Functions**, keeping API keys server-side and off the client.

---

## Architecture

```
Angular App
    │
    │ HTTP (authenticated Appwrite session)
    ▼
Appwrite Edge Function  ←── User-supplied API key (env var)
    │
    │ API call
    ▼
AI Provider (Gemini / OpenAI / Anthropic)
    │
    ▼
Structured JSON response
    │
    ▼
Angular App → pre-fills form fields
```

The `AiEstimationService` in Angular handles the Edge Function calls and maps responses back to reactive form signals.

---

## User-Supplied API Keys

Each agent is independently configurable. Users supply their own AI provider and API key during household setup. Keys are stored **only** in Appwrite Edge Function environment variables — never in the database, local storage, or client-side code.

Configuration is stored per-agent via the Household settings UI, which writes to Appwrite Function environment variables using the Appwrite SDK (requires admin-level Appwrite API key, kept on the server).

---

## Agent 1: Vision Tagger

**Config file:** `ai-vision-config.json`

| | |
|---|---|
| **Trigger** | User takes/uploads a photo — in either **Create** or **Find** context |
| **Input** | `{ image: string (base64), context: 'create' \| 'find' }` |
| **Output (create)** | `{ name, category, tags[], manufacturer?, modelNumber?, serialNumber?, condition, prefill: Partial<Item> }` |
| **Output (find)** | `{ searchTerms: string[], prefill: Partial<Item> }` |

### Create context

When the user photographs a new item to add to the inventory, the agent identifies the item, suggests a name and category, extracts any visible text (brand name, model number, serial number printed on the item), and infers a condition estimate from the image quality. The full output is used to pre-fill the Add Item form.

### Find context

When the user photographs an existing object to locate its record in the inventory, the agent returns ranked `searchTerms` — descriptive terms the `ItemIdentificationService` uses to fuzzy-search RxDB item names, categories, and tags. It also returns a `prefill` payload so that if no match is found, the Add Item form can still be pre-populated (seamless Create fallback).

```typescript
// Find context example output
{
  searchTerms: ['Nikon FM2', 'film camera', '35mm SLR', 'Nikon'],
  prefill: {
    name: 'Nikon FM2',
    category: 'Photography',
    tags: ['camera', 'film', 'SLR', 'Nikon'],
    manufacturer: 'Nikon',
    condition: 'good'
  }
}
```

**Graceful degradation:** If no API key is configured or the call fails, the form remains pre-filled with empty defaults and a toast notification informs the user that AI tagging is unavailable. In Find context, the app falls back to a manual text search.

---

## Agent 2: Valuation Expert

**Config file:** `ai-valuation-config.json`

| | |
|---|---|
| **Trigger** | User clicks "Estimate Value" on an item |
| **Input** | `{ name, manufacturer, modelNumber, condition, acquisitionDate }` |
| **Output** | `{ estimatedCurrentValue, estimatedGarageSaleValue, confidenceScore, reasoning }` |

The agent researches the item's make/model against live market data (eBay sold listings, product databases) to return a current resale value and an appropriate garage sale price. The `confidenceScore` (0–1) is displayed to the user so they can judge reliability.

**Streaming support:** For detailed valuations, the `reasoning` field may be long. The Edge Function supports streaming responses, and the Angular UI renders the reasoning text progressively as it arrives.

---

## Agent 3: Marketplace Copywriter

**Config file:** `ai-description-config.json`

| | |
|---|---|
| **Trigger** | User stages an item for a garage sale or clicks "Generate Listing" |
| **Input** | `{ name, description, condition, tags[], askingPrice, platform }` |
| **Output** | `{ title, description, hashtags[] }` |

The agent generates SEO-friendly, platform-specific listings optimised for each marketplace (Facebook Marketplace, eBay, Gumtree, Nextdoor). The output is inserted into the item's syndication clipboard buffer.

**Platform variants:** The `platform` input allows the function to tailor tone and format — Facebook Marketplace descriptions are casual and local; eBay listings are more formal with keyword-rich titles.

---

## Agent 4: Receipt Parser

**Config file:** `ai-receipt-config.json`

| | |
|---|---|
| **Trigger** | User uploads or photographs a purchase receipt |
| **Input** | Base64-encoded receipt image |
| **Output** | `{ items: [{ name, acquisitionPrice, acquisitionDate }] }` |

The receipt parser reads a scanned receipt and returns structured line-item data. This allows users to bulk-add recently purchased items with accurate acquisition dates and prices — significantly reducing manual data entry.

**Multi-item receipts:** The agent returns an array, allowing the user to select which line items to create as HouseHold records. A confirmation UI shows the parsed items before they are committed.

**Graceful degradation:** If parsing fails or confidence is low, the user is shown the raw extracted text and asked to confirm/correct the values manually.

---

## Error Handling

All AI agent calls follow this pattern in the Angular service:

```typescript
async callAgent<T>(functionId: string, payload: object): Promise<T | null> {
  try {
    const result = await appwrite.functions.createExecution(
      functionId,
      JSON.stringify(payload),
      false
    );
    return JSON.parse(result.responseBody) as T;
  } catch (error) {
    console.error(`Agent ${functionId} failed:`, error);
    this.aiError.set(`AI service unavailable. Please fill in details manually.`);
    return null;
  }
}
```

The `aiError` signal is consumed by a dismissible banner in the item form. The form always remains editable regardless of AI availability.

---

## Adding a New Agent

1. Create a new Appwrite Edge Function with a descriptive name (e.g. `ai-depreciation-advisor`).
2. Add the user's API key as an environment variable in the function settings.
3. Write the function handler to accept a JSON payload, call the AI provider, and return a structured JSON response.
4. Add a new `AgentConfig` entry in the household settings.
5. Create a corresponding method in `AiEstimationService`.
6. Write unit tests mocking the Edge Function response.
