# JSON Schema Developer — Showcase Project

> **Context**: Built as a working example for the [micro1 Full-Stack Engineer (JSON Schema Developer)](https://app.micro1.ai) role — Q5: *"Please describe your experience utilizing JSON Schema. Links and examples are appreciated."*

📖 **[→ Read the Full Documentation](./DOCUMENTATION.md)** — how every schema works, keyword reference, test suite walkthrough, error guide, and production context.

## What This Is

A standalone Node.js project that demonstrates real-world JSON Schema expertise, derived directly from a **production NestJS workforce management API** ([`myrobin-centralized-api`](https://github.com/didikurniap)) deployed on Google Cloud Run.

Rather than inventing toy examples, every schema here is extracted from actual Prisma models, DTOs, and validation rules used in production.

---

## Schemas

| Schema | Source | Complexity |
|---|---|---|
| `worker.schema.json` | `workers` table · Prisma model | `$defs`, `format`, `pattern`, `enum` |
| `payment-submission.schema.json` | `payment_submission` table | `if/then/else` conditional, `enum` |
| `job-partner.schema.json` | `job_partners` table | 9 deeply nested `$defs` + `$ref` |
| `activity-log.schema.json` | `activity_logs_centralization` | `oneOf` discriminator, `if/then` |
| `sync-batch-request.schema.json` | API Gateway contract | `$ref` to other schemas, `maxItems` |

---

## Key JSON Schema Features Demonstrated

### 1. Format Validation — `ajv-formats`
```json
{ "type": "string", "format": "uuid" }
{ "type": "string", "format": "date" }
{ "type": "string", "format": "date-time" }
{ "type": "string", "format": "email" }
{ "type": "string", "format": "uri" }
```

### 2. Pattern Matching — Indonesian-specific rules
```json
// Indonesian KTP — exactly 16 numeric digits
{ "pattern": "^[0-9]{16}$" }

// NPWP tax number — exactly 15 digits
{ "pattern": "^[0-9]{15}$" }

// Indonesian phone — must start with +62, 62, or 0
{ "pattern": "^(\\+62|62|0)[0-9]{8,13}$" }

// Bank account — numeric only, 8-20 digits
{ "pattern": "^[0-9]{8,20}$" }
```

### 3. Deeply Nested `$defs` + `$ref` (JobPartner)
```json
{
  "$defs": {
    "PersonalInformation": { ... },
    "EmploymentInformation": { ... },
    "SalaryInformation":     { ... },
    "BankInformation":       { ... },
    "TaxInformation":        { ... },
    "BpjsInformation":       { ... },
    "EmergencyContact":      { ... },
    "Documents":             { ... },
    "CompletenessFlags":     { ... }
  },
  "properties": {
    "personalInformation": { "$ref": "#/$defs/PersonalInformation" },
    "bpjsInformation":     { "$ref": "#/$defs/BpjsInformation" }
  }
}
```

### 4. Conditional Validation — `if/then/else`

Business rule: *"A PaymentSubmission record marked as KYC Verified must always have complete bank information before it can be queued for payment processing."*

```json
{
  "if": {
    "properties": { "statusKyc": { "const": "Verified" } },
    "required": ["statusKyc"]
  },
  "then": {
    "required": ["bankName", "bankAccountNumber", "bankAccountName"]
  }
}
```

### 5. Enum Validation — Domain-constrained fields
```json
// Payment source — maps to Google Apps Script form origins
{ "enum": ["pengajuan_ca", "pengajuan_internal", "pengajuan_spx", "pengajuan_nonspx", null] }

// Indonesian PTKP tax status
{ "enum": ["TK/0", "TK/1", "TK/2", "TK/3", "K/0", "K/1", "K/2", "K/3", "K/I/0", "K/I/1", "K/I/2", "K/I/3", null] }

// Employment type
{ "enum": ["PKWT", "PKWTT", "Kontrak", "Magang", null] }
```

---

## Production Context

These schemas back a real data pipeline:

```
Google Sheets (4 sources)
  → Google Apps Script (batch)
  → POST /api/v1/payment-submission/sync
  → JSON Schema validation (AJV)
  → BullMQ paymentSubmissionMigrationQueue
  → processBatch() — delta sync with change detection
  → PostgreSQL (via Prisma)
```

The `source` field in `payment-submission.schema.json` was added in [migration `20250327`](../myrobin-centralized-api/prisma/migrations) — the enum values directly map to the four Apps Script files that push data.

---

## Setup & Run

```bash
cd json-schema-showcase
npm install

# Interactive demo — 5 chapters
npm start

# Full test suite — 20 validation cases across 3 schemas
npm test
```

---

## AJV Configuration

```js
const ajv = new Ajv({
  allErrors: true,     // Report ALL errors, not just the first
  coerceTypes: false,  // Strict — never silently coerce types
  useDefaults: true,   // Apply schema "default" values
  strict: false,       // Allow unknown keywords like $defs
});
addFormats(ajv);   // uuid, date, date-time, email, uri
addErrors(ajv);    // Custom errorMessage keyword support
```

---

*Didi Kurnia Rumapea — Backend Engineer · NestJS · PostgreSQL · Google Cloud Run*
