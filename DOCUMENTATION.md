# JSON Schema Showcase — Complete Documentation

**Author:** Didi Kurnia Rumapea  
**Project path:** `f:/backend/micro1/json-schema-showcase`  
**Context:** micro1 Full-Stack Engineer (JSON Schema Developer) — Q5 Answer  
**Production source:** [`myrobin-centralized-api`](../myrobin-centralized-api) — NestJS API on Google Cloud Run

---

## Table of Contents

1. [What is JSON Schema?](#1-what-is-json-schema)
2. [Project Overview](#2-project-overview)
3. [Architecture & File Map](#3-architecture--file-map)
4. [How It Works — End-to-End Flow](#4-how-it-works--end-to-end-flow)
5. [The Validator Engine (AJV)](#5-the-validator-engine-ajv)
6. [Schema Deep-Dives](#6-schema-deep-dives)
   - [6.1 Worker Schema](#61-worker-schema)
   - [6.2 PaymentSubmission Schema](#62-paymentsubmission-schema)
   - [6.3 JobPartner Schema](#63-jobpartner-schema)
   - [6.4 ActivityLog Schema](#64-activitylog-schema)
   - [6.5 SyncBatchRequest Schema](#65-syncbatchrequest-schema)
7. [JSON Schema Keywords Explained](#7-json-schema-keywords-explained)
8. [Test Suite Walkthrough](#8-test-suite-walkthrough)
9. [Connection to Production Code](#9-connection-to-production-code)
10. [Running the Project](#10-running-the-project)
11. [Common Errors & What They Mean](#11-common-errors--what-they-mean)

---

## 1. What is JSON Schema?

JSON Schema is a **vocabulary that describes the shape and constraints of JSON data**. Think of it as a contract — a machine-readable specification that answers:

- What fields are **required**?
- What **type** should each value be (`string`, `number`, `boolean`, `array`, `object`)?
- What **format** must strings follow (`uuid`, `email`, `date-time`, `uri`)?
- What **pattern** (regex) must a string match?
- What **values** are allowed (`enum`)?
- How do fields **depend on each other** (conditional validation)?

A JSON Schema document is itself a JSON file. Validation libraries (like **AJV**) read the schema and evaluate any payload against it.

```
JSON Schema File (.json)
        ↓
   AJV Validator
        ↓
   Your Payload (JSON)   →  ✅ valid  |  ❌ invalid + error details
```

**Draft used:** JSON Schema Draft-07 (`"$schema": "http://json-schema.org/draft-07/schema#"`)

---

## 2. Project Overview

This project showcases **5 schemas** derived directly from production Prisma models in `myrobin-centralized-api`. Every constraint was chosen because it enforces a real business or data integrity rule — not invented for demonstration purposes.

| Schema | Production Table | Primary Feature |
|---|---|---|
| `worker.schema.json` | `workers` | `format`, `pattern`, `$defs`, `enum` |
| `payment-submission.schema.json` | `payment_submission` | `if/then/else` conditional |
| `job-partner.schema.json` | `job_partners` | 9 deeply nested `$defs` + `$ref` |
| `activity-log.schema.json` | `activity_logs_centralization` | `oneOf`, `if/then` |
| `sync-batch-request.schema.json` | API contract (no table) | cross-schema `$ref`, `maxItems` |

---

## 3. Architecture & File Map

```
json-schema-showcase/
│
├── package.json                    ← npm config, AJV dependencies
├── README.md                       ← Quick-start guide
├── DOCUMENTATION.md                ← This file
│
└── src/
    │
    ├── index.js                    ← Interactive demo (5 chapters, run via `npm start`)
    ├── validator.js                ← AJV singleton — schema registry + validate() function
    │
    ├── schemas/                    ← All JSON Schema files
    │   ├── worker.schema.json
    │   ├── payment-submission.schema.json
    │   ├── job-partner.schema.json
    │   ├── activity-log.schema.json
    │   └── sync-batch-request.schema.json
    │
    └── tests/
        ├── run-all.js              ← Test suite runner (20 cases)
        └── fixtures/
            ├── worker.fixtures.js              ← valid + invalid Worker payloads
            ├── payment-submission.fixtures.js  ← valid + invalid PaymentSubmission payloads
            └── job-partner.fixtures.js         ← valid + invalid JobPartner payloads
```

---

## 4. How It Works — End-to-End Flow

### Step 1 — Schema files are loaded at startup

When any script `require('./validator')`, the `SchemaValidator` constructor runs:

```js
// validator.js — constructor
this.ajv = new Ajv({ allErrors: true, coerceTypes: false, ... });
addFormats(this.ajv);   // adds: uuid, date, date-time, email, uri, etc.
addErrors(this.ajv);    // adds: errorMessage keyword
this._loadSchemas();    // reads all .schema.json files from disk
```

Each schema is added to AJV's internal registry via `ajv.addSchema(schema)`. AJV **pre-compiles** each schema into a fast validation function at this point — not at call time.

```
┌─────────────────────────────────────────────────────────────┐
│                     STARTUP (once)                          │
│                                                             │
│  Read worker.schema.json        → ajv.addSchema()          │
│  Read payment-submission...json → ajv.addSchema()          │
│  Read job-partner.schema.json   → ajv.addSchema()          │
│  Read activity-log.schema.json  → ajv.addSchema()          │
│  Read sync-batch-request...json → ajv.addSchema()          │
│                           ↓                                 │
│              Compiled validate functions cached             │
└─────────────────────────────────────────────────────────────┘
```

### Step 2 — A payload arrives

```js
const result = validator.validate('payment-submission', {
  id: 'b2c3d4e5-0000-4000-8000-000000000001',
  statusKyc: 'Verified',
  // bankName is missing — should fail!
});
```

### Step 3 — AJV runs the compiled validate function

AJV evaluates every keyword in the schema against the payload:

```
AJV checks payment-submission schema:
  ✓ type: "object"                   → payload is an object
  ✓ required: ["id"]                 → id present
  ✓ id format: "uuid"                → valid UUID
  ✓ statusKyc enum check             → "Verified" is in the enum
  ✗ if/then check:
      IF statusKyc === "Verified"    → TRUE
      THEN bankName is required      → MISSING ❌
      THEN bankAccountNumber required → MISSING ❌
      THEN bankAccountName required  → MISSING ❌
```

### Step 4 — Errors are returned

Because `allErrors: true` is set, AJV collects **all** violations (not just the first one):

```js
// result from validator.validate()
{
  valid: false,
  summary: "❌ Invalid PaymentSubmission — 3 error(s)",
  errors: [
    { field: "", message: "must have required property 'bankName'", keyword: "required" },
    { field: "", message: "must have required property 'bankAccountNumber'", keyword: "required" },
    { field: "", message: "must have required property 'bankAccountName'", keyword: "required" }
  ]
}
```

---

## 5. The Validator Engine (AJV)

**File:** `src/validator.js`

AJV (Another JSON Validator) is the most widely used JSON Schema validator for JavaScript — it compiles schemas to optimized functions for high-throughput validation.

### Configuration Options Explained

```js
const ajv = new Ajv({
  allErrors: true,    // ① Collect ALL validation errors, not just the first
  strict: false,      // ② Allow unknown keywords like $defs (Draft-07 compat)
  coerceTypes: false, // ③ Never silently convert "123" → 123. Fail loudly.
  useDefaults: true,  // ④ Apply "default" values defined in schema to data
  verbose: true,      // ⑤ Include parentData in errors for richer context
});
```

| Option | Why It Matters |
|---|---|
| `allErrors: true` | In production, you want to return all errors to the client in one response, not force them to fix one at a time. Mirrors NestJS `ValidationPipe` behavior with `class-validator`. |
| `coerceTypes: false` | Data integrity — the pipeline must reject `"123"` where `123` is expected. Silent coercion hides data quality bugs. |
| `useDefaults: true` | Schema can define `"default": "Pending"` on `statusKyc` — AJV will write it to the object if the field is absent. |
| `strict: false` | Needed for Draft-07 `$defs` keyword compatibility. Without this, AJV v8 throws on unknown keywords. |

### Plugins

```js
addFormats(ajv);  // from ajv-formats
```
Adds keyword support for: `date`, `date-time`, `time`, `duration`, `uri`, `uri-reference`, `uri-template`, `url`, `email`, `hostname`, `ipv4`, `ipv6`, `uuid`, `json-pointer`, `relative-json-pointer`, `regex`.

```js
addErrors(ajv);   // from ajv-errors
```
Adds the `errorMessage` keyword — lets you write human-readable messages per field:
```json
{
  "identityNumber": { "type": "string", "pattern": "^[0-9]{16}$" },
  "errorMessage": {
    "properties": {
      "identityNumber": "KTP number must be exactly 16 numeric digits"
    }
  }
}
```

### The `validate()` method

```js
validate(schemaName, data) {
  const schema = this.schemas[schemaName];        // look up by name
  const validateFn = this.ajv.getSchema(schema.$id); // get compiled function
  const valid = validateFn(data);                 // run validation

  return {
    valid,                                        // true | false
    errors: valid ? null : this._formatErrors(validateFn.errors),
    summary: valid
      ? `✅ Valid ${schema.title}`
      : `❌ Invalid ${schema.title} — ${validateFn.errors.length} error(s)`,
  };
}
```

The `_formatErrors()` method maps raw AJV error objects to a cleaner shape:

```js
// Raw AJV error
{
  instancePath: "/bankInformation/bankAccountNumber",
  schemaPath: "#/$defs/BankInformation/properties/bankAccountNumber/pattern",
  keyword: "pattern",
  params: { pattern: "^[0-9]{8,20}$" },
  message: "must match pattern \"^[0-9]{8,20}$\""
}

// After _formatErrors()
{
  field: "/bankInformation/bankAccountNumber",
  message: 'must match pattern "^[0-9]{8,20}$"',
  keyword: "pattern",
  params: { pattern: "^[0-9]{8,20}$" },
  schemaPath: "#/$defs/BankInformation/properties/bankAccountNumber/pattern"
}
```

---

## 6. Schema Deep-Dives

---

### 6.1 Worker Schema

**File:** `src/schemas/worker.schema.json`  
**Source table:** `workers` (via `prisma/schema.prisma`)  
**Required fields:** `id`, `identityNumber`

#### Root-level structure

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "$id": "https://api.myrobin.id/schemas/worker.schema.json",
  "title": "Worker",
  "type": "object",
  "required": ["id", "identityNumber"],
  "additionalProperties": false,
  "properties": { ... },
  "$defs": { ... }
}
```

- **`$schema`** — declares the JSON Schema draft version being used
- **`$id`** — unique URI identifier used by AJV to register and cross-reference this schema
- **`additionalProperties: false`** — any property not listed in `properties` will cause validation to fail. Prevents unknown fields from silently passing through to the database.

#### Key fields and their constraints

| Field | Constraint | Why |
|---|---|---|
| `id` | `format: "uuid"` | Primary key must be a valid UUID v4 |
| `identityNumber` | `pattern: "^[0-9]{16}$"` | Indonesian KTP ID is always exactly 16 digits |
| `kkNumber` | `pattern: "^[0-9]{16}$"` | Indonesian family card (KK) also 16 digits |
| `npwpNumber` | `pattern: "^[0-9]{15}$"` | NPWP tax number is exactly 15 digits |
| `whatsappNumber` | `pattern: "^(\\+62|62|0)[0-9]{8,13}$"` | Indonesian phone prefix rules |
| `email` | `format: "email"` | RFC 5322 email validation |
| `birthdate` | `format: "date"` | ISO-8601 `YYYY-MM-DD` |
| `createdAt` | `format: "date-time"` | ISO-8601 full timestamp |
| `bloodType` | `enum: ["A","B","AB","O",null]` | Only valid blood types accepted |
| `religion` | `enum: [6 values + null]` | Indonesian legal religion categories |
| `gender` | `enum: ["Laki-laki","Perempuan",null]` | Indonesian gender values |

#### Nullable fields — `type: ["string", "null"]`

Most fields from the Prisma model are marked `String?` (optional), mapped to:
```json
{ "type": ["string", "null"] }
```
This allows both a string value **and** `null`. It does **not** allow the field to be missing (`undefined`) — for that, simply omit the field from `required[]`.

#### `$defs` — Reusable sub-schemas

```json
"$defs": {
  "EmergencyContact": { ... },
  "BankInformation":  { ... },
  "TaxInformation":   { ... },
  "WorkerDocuments":  { ... }
}
```

These are **local schema definitions** — named blocks that can be referenced anywhere in the same file using `$ref`. They don't validate by themselves; they only validate when referenced.

```json
"properties": {
  "bankInformation": { "$ref": "#/$defs/BankInformation" },
  "taxInformation":  { "$ref": "#/$defs/TaxInformation" }
}
```

The `#` means "this document root", `/$defs/BankInformation` is the JSON Pointer path.

#### EmergencyContact sub-schema

```json
"EmergencyContact": {
  "type": "object",
  "required": ["contactNumber", "contactName", "relationship"],
  "additionalProperties": false,
  "properties": {
    "contactNumber": { "type": "string", "pattern": "^(\\+62|62|0)[0-9]{8,13}$" },
    "contactName":   { "type": "string", "maxLength": 100 },
    "relationship":  { "type": "string", "enum": ["Orang Tua", "Suami/Istri", "Saudara", "Teman", "Lainnya"] }
  }
}
```

Used by the `emergencyContacts` array:
```json
"emergencyContacts": {
  "type": "array",
  "minItems": 0,
  "maxItems": 3,
  "items": { "$ref": "#/$defs/EmergencyContact" }
}
```

Every item in the array must conform to `EmergencyContact`. With `maxItems: 3`, a 4th contact will fail validation.

---

### 6.2 PaymentSubmission Schema

**File:** `src/schemas/payment-submission.schema.json`  
**Source table:** `payment_submission`  
**Required fields:** `id` only  
**Key feature:** `if/then/else` conditional validation

#### The `source` field

This field was added in the `20250327` database migration. It tracks **which Google Apps Script** submitted the record:

```json
"source": {
  "type": ["string", "null"],
  "enum": ["pengajuan_ca", "pengajuan_internal", "pengajuan_spx", "pengajuan_nonspx", null]
}
```

The enum values directly correspond to the 4 Apps Script files:
- `Pengajuan-Data-Valid.js` → `pengajuan_ca`
- `Invalid-Data-to-Revalidate.js` → `pengajuan_internal`
- `form-pengajuan-data-rek.js` → `pengajuan_spx` / `pengajuan_nonspx`

#### `if/then/else` — Conditional Validation (The Most Important Feature)

This is the most powerful feature in this schema. It enforces a **business rule** as a schema constraint:

> **Rule:** If a payment submission is marked as KYC Verified, then bank information is mandatory — because a Verified record must be ready for downstream payment processing.

```json
"if": {
  "properties": {
    "statusKyc": { "const": "Verified" }
  },
  "required": ["statusKyc"]
},
"then": {
  "required": ["bankName", "bankAccountNumber", "bankAccountName"],
  "properties": {
    "bankName":          { "type": "string" },
    "bankAccountNumber": { "type": "string" },
    "bankAccountName":   { "type": "string" }
  }
},
"else": {}
```

**How AJV evaluates this:**

```
Step 1: Evaluate the "if" subschema
  → Does the data have statusKyc === "Verified"?
  
  YES → Apply "then" constraints (bankName/accountNumber/accountName required)
  NO  → Apply "else" constraints (empty = no additional constraints)
```

**Scenario table:**

| `statusKyc` | `bankName` present | Result |
|---|---|---|
| `"Verified"` | ✅ yes | ✅ Valid |
| `"Verified"` | ❌ no | ❌ Invalid — required property missing |
| `"Pending"` | ❌ no | ✅ Valid — `else: {}` applies |
| `"Rejected"` | ❌ no | ✅ Valid — `else: {}` applies |
| `null` | ❌ no | ✅ Valid — `else: {}` applies |

#### `additionalProperties: true`

Unlike `worker.schema.json`, this schema allows extra fields. This is intentional — the Google Apps Script may attach staging metadata (`sheetName`) that is stripped in `processBatch()` before the DB upsert. Setting `additionalProperties: false` here would reject those internal fields.

---

### 6.3 JobPartner Schema

**File:** `src/schemas/job-partner.schema.json`  
**Source table:** `job_partners`  
**Required fields:** `id` only  
**Key feature:** 9 deeply nested `$defs` — the most structurally complex schema

#### Why so many sub-schemas?

The `job_partners` table has 60+ columns. Flattening all of them into one level would make the schema unreadable and unmaintainable. Instead, fields are grouped into **9 named sub-schemas** that mirror logical business domains:

```
JobPartner
├── personalInformation     → name, KTP, KK, gender, religion, education...
├── employmentInformation   → company, role, contract type, resign reason...
├── salaryInformation       → base salary, allowances...
├── bankInformation         → bank name, account number, passbook photo...
├── taxInformation          → PTKP status, NPWP number, completeness flags...
├── bpjsInformation         → BPJS TK number, BPJS Kes number, status...
├── emergencyContacts[]     → up to 3 contacts (array of EmergencyContact)
├── documents               → photo URLs for KTP, KK, SIM, SKCK, STNK...
└── completenessFlags       → fraud/payment data completeness tracking dates
```

#### How `$ref` chains work

```json
// Root schema
"properties": {
  "bpjsInformation": { "$ref": "#/$defs/BpjsInformation" }
}

// $defs section
"$defs": {
  "BpjsInformation": {
    "type": "object",
    "additionalProperties": false,
    "properties": {
      "bpjsTkNumber":               { "type": ["string", "null"] },
      "bpjsKesNumber":              { "type": ["string", "null"] },
      "bpjsKesStatus":              { "type": ["string", "null"], "enum": ["Aktif", "Tidak Aktif", null] },
      "bpjsKesParticipation":       { "type": ["string", "null"], "enum": ["Ya", "Tidak", null] },
      "bpjsKesParticipationReason": { "type": ["string", "null"], "maxLength": 255 }
    }
  }
}
```

When AJV encounters `"$ref": "#/$defs/BpjsInformation"`, it:
1. Resolves the JSON Pointer `#/$defs/BpjsInformation` within the current document
2. Substitutes the entire referenced sub-schema in place
3. Validates the value of `bpjsInformation` against that sub-schema

#### PTKP enum — Indonesian tax law encoded as schema

```json
"ptkpFunction": {
  "enum": ["TK/0","TK/1","TK/2","TK/3","K/0","K/1","K/2","K/3","K/I/0","K/I/1","K/I/2","K/I/3", null]
}
```

These values encode Indonesian Penghasilan Tidak Kena Pajak (non-taxable income threshold) categories:
- `TK` = Tidak Kawin (Unmarried)
- `K` = Kawin (Married)
- `K/I` = Kawin, spouse also works
- Number suffix = number of dependents (0-3)

#### `SalaryInformation` — numeric rules

```json
"SalaryInformation": {
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "basedSalary": {
      "type": ["number", "null"],
      "minimum": 0,
      "description": "Monthly base salary in IDR"
    },
    "positionAllowance":       { "type": ["number", "null"], "minimum": 0 },
    "transportationAllowance": { "type": ["number", "null"], "minimum": 0 }
  }
}
```

`minimum: 0` prevents negative salaries — a numeric bounds check enforced by the schema, not application code.

---

### 6.4 ActivityLog Schema

**File:** `src/schemas/activity-log.schema.json`  
**Source table:** `activity_logs_centralization`  
**Key feature:** `oneOf` + `if/then`

#### Purpose

Every change to a `Worker` or `JobPartner` record is audited. The log stores:
- `beforeData` — snapshot of the entity before the change
- `afterData` — snapshot after the change
- `changes` — delta (only changed fields)

#### `if/then` — Action-based requirement

```json
"if": {
  "properties": { "action": { "const": "update" } },
  "required": ["action"]
},
"then": {
  "required": ["entityId", "beforeData"],
  "properties": {
    "beforeData": { "not": { "type": "null" } }
  }
}
```

**Rule:** An `update` action must always include `entityId` and a non-null `beforeData`. A `create` action does not need a `beforeData` (there's nothing to compare against).

#### `oneOf` — Discriminated union on `changes`

```json
"changes": {
  "oneOf": [
    {
      "title": "WorkerChanges",
      "type": "object",
      "description": "Partial Worker object"
    },
    {
      "title": "JobPartnerChanges",
      "type": "object",
      "description": "Partial JobPartner object"
    }
  ]
}
```

`oneOf` means the value must match **exactly one** of the listed sub-schemas. This is a simplified discriminated union — in a more advanced implementation, you would add a `discriminator` to distinguish which sub-schema applies based on `entityType`.

---

### 6.5 SyncBatchRequest Schema

**File:** `src/schemas/sync-batch-request.schema.json`  
**Type:** API Gateway contract (no direct DB table)  
**Key feature:** cross-schema `$ref`, array size limits

#### Purpose

This schema validates the **HTTP request body** sent to `POST /api/v1/payment-submission/sync`. It is the entry point of the data pipeline — malformed payloads are rejected here before touching the BullMQ queue or the database.

```
Google Apps Script
    ↓ POST /api/v1/payment-submission/sync
SyncBatchRequest schema validates:
  ✓ sessionId exists and is a non-empty string
  ✓ syncTimestamp is a valid ISO-8601 date-time
  ✓ editedBy is provided (who triggered this sync)
  ✓ sheetName is one of the 4 known sheet names
  ✓ records array has 1–1000 items
  ✓ each record in records[] validates against PaymentSubmission schema
    ↓
BullMQ paymentSubmissionMigrationQueue
    ↓
processBatch() → PostgreSQL upsert
```

#### Cross-schema `$ref`

```json
"records": {
  "type": "array",
  "minItems": 1,
  "maxItems": 1000,
  "items": {
    "$ref": "payment-submission.schema.json"
  }
}
```

This references an **external** schema by its filename (resolved relative to the current schema, or by AJV's registered `$id`). Every item in the `records` array must satisfy the full `PaymentSubmission` schema — including its `if/then/else` KYC rule.

#### `maxItems: 1000` — queue safety

Google Apps Script sends data in batches. Without a cap, a single oversized payload could exhaust BullMQ job memory limits (BullMQ jobs are stored in Redis with a default max payload size). The schema enforces this at the API boundary.

---

## 7. JSON Schema Keywords Explained

### Core Type Keywords

| Keyword | Example | Meaning |
|---|---|---|
| `type` | `"string"` | Value must be this type |
| `type` (array) | `["string", "null"]` | Value can be a string OR null |
| `required` | `["id", "name"]` | These properties must be present |
| `additionalProperties` | `false` | No extra properties allowed |
| `properties` | `{ "name": {...} }` | Define shape of each property |

### String Keywords

| Keyword | Example | Meaning |
|---|---|---|
| `format` | `"uuid"`, `"email"`, `"date"` | String must match this named format |
| `pattern` | `"^[0-9]{16}$"` | String must match this regex |
| `minLength` | `1` | Minimum character count |
| `maxLength` | `100` | Maximum character count |
| `enum` | `["A","B","AB","O"]` | Value must be one of these |
| `const` | `"Verified"` | Value must be exactly this |

### Number Keywords

| Keyword | Example | Meaning |
|---|---|---|
| `minimum` | `0` | Value must be ≥ this |
| `maximum` | `20` | Value must be ≤ this |
| `multipleOf` | `1` | Value must be a multiple of this |

### Array Keywords

| Keyword | Example | Meaning |
|---|---|---|
| `items` | `{ "$ref": "..." }` | Schema each array item must satisfy |
| `minItems` | `0` | Minimum number of items |
| `maxItems` | `3` | Maximum number of items |
| `uniqueItems` | `true` | All items must be unique |

### Composition Keywords

| Keyword | Meaning |
|---|---|
| `$ref` | Reference another schema (by JSON Pointer or URI) |
| `$defs` | Define reusable sub-schemas (use with `$ref`) |
| `oneOf` | Value must match exactly ONE of the listed sub-schemas |
| `anyOf` | Value must match AT LEAST ONE sub-schema |
| `allOf` | Value must match ALL sub-schemas |
| `not` | Value must NOT match the sub-schema |
| `if/then/else` | Apply `then` constraints when `if` matches, `else` otherwise |

### Metadata Keywords (informational only)

| Keyword | Meaning |
|---|---|
| `title` | Human-readable schema name |
| `description` | Explains the field or schema |
| `examples` | Sample valid values (not validated) |
| `default` | Default value AJV writes if field is missing (`useDefaults: true`) |

---

## 8. Test Suite Walkthrough

**File:** `src/tests/run-all.js`

The test suite runs 20 validation cases across 3 schemas. Each case is a call to `validator.runCheck()`:

```js
validator.runCheck(
  label,       // human-readable description
  schemaName,  // 'worker' | 'payment-submission' | 'job-partner'
  data,        // the JSON payload to validate
  expectValid  // true = this should pass, false = this should fail
)
```

The test passes if `result.valid === expectValid`.

### Suite 1 — Worker Schema (7 cases)

| # | Test | Expected |
|---|---|---|
| 1 | Full valid worker with all optional fields | ✅ valid |
| 2 | Minimal worker — only `id` + `identityNumber` | ✅ valid |
| 3 | KTP 15 digits (must be 16) | ❌ invalid |
| 4 | Email format `not-an-email-address` | ❌ invalid |
| 5 | `id` as `"not-a-uuid"` | ❌ invalid |
| 6 | `bloodType: "C+"` — not in enum | ❌ invalid |
| 7 | NPWP 14 digits (must be 15) | ❌ invalid |

### Suite 2 — PaymentSubmission Schema (7 cases)

| # | Test | Expected |
|---|---|---|
| 1 | Verified KYC with complete bank info | ✅ valid |
| 2 | Pending KYC — bank fields absent | ✅ valid |
| 3 | Minimal record — only `id` | ✅ valid |
| 4 | Verified KYC BUT bank fields missing | ❌ invalid |
| 5 | `source: "pengajuan_unknown_sheet"` — not in enum | ❌ invalid |
| 6 | `bankAccountNumber: "BCA-1234567"` — letters not allowed | ❌ invalid |
| 7 | `identityNumber` 17 digits (must be 16) | ❌ invalid |

### Suite 3 — JobPartner Schema (6 cases)

| # | Test | Expected |
|---|---|---|
| 1 | Full valid JobPartner — all 8 nested objects | ✅ valid |
| 2 | Minimal JobPartner — only `id` | ✅ valid |
| 3 | `basedSalary: -5000` — violates `minimum: 0` | ❌ invalid |
| 4 | 4 emergency contacts — violates `maxItems: 3` | ❌ invalid |
| 5 | `employmentType: "Freelance"` — not in enum | ❌ invalid |
| 6 | `ptkpFunction: "TK/5"` — not a valid PTKP status | ❌ invalid |

### Running the tests

```bash
node src/tests/run-all.js
```

Output format:
```
════════════════════════════════════════════════════════════
  SUITE: Worker Schema — Production workers table
════════════════════════════════════════════════════════════

  ✅ PASS [SHOULD PASS] Full valid worker with all optional fields
         ✅ Valid Worker

  ✅ PASS [SHOULD FAIL] KTP number too short (15 digits, must be 16)
         ❌ Invalid Worker — 1 error(s)
         → /identityNumber: must match pattern "^[0-9]{16}$"
```

If any assertions fail (a case that should pass actually fails, or vice versa), the process exits with code `1`.

---

## 9. Connection to Production Code

### Prisma Schema → JSON Schema

The schemas are hand-derived from `myrobin-centralized-api/prisma/schema.prisma`. Here is an example mapping:

**Prisma model:**
```prisma
model Worker {
  id             String    @id @default(uuid()) @db.Uuid
  identityNumber String    @map("identity_number")
  email          String?
  birthdate      DateTime? @db.Date
  bloodType      String?   @map("blood_type")
  ...
}
```

**JSON Schema equivalent:**
```json
{
  "type": "object",
  "required": ["id", "identityNumber"],
  "properties": {
    "id":             { "type": "string",         "format": "uuid"  },
    "identityNumber": { "type": "string",         "pattern": "^[0-9]{16}$" },
    "email":          { "type": ["string","null"], "format": "email" },
    "birthdate":      { "type": ["string","null"], "format": "date"  },
    "bloodType":      { "type": ["string","null"], "enum": ["A","B","AB","O",null] }
  }
}
```

Mapping rules:
- `String` → `"type": "string"` + required
- `String?` → `"type": ["string", "null"]` (optional / nullable)
- `@db.Uuid` → `"format": "uuid"`
- `@db.Date` → `"format": "date"`
- `DateTime` → `"format": "date-time"`
- `Float?` → `"type": ["number", "null"]`
- `Int?` → `"type": ["integer", "null"]`
- Business enum values → `"enum": [...]`

### Zod vs JSON Schema

The production codebase uses **both**:

| Layer | Tool | Location |
|---|---|---|
| DTO validation (NestJS controller) | `class-validator` decorators | `dto/*.dto.ts` |
| Domain validation | `zod` | `job-partner.validation.ts` |
| API contract / queue ingestion | JSON Schema (this project) | `schemas/*.schema.json` |

JSON Schema is used at the **API contract level** — it's language-agnostic, can be shared with frontend teams, used in API Gateways (AWS API Gateway, Kong, etc.), and serves as living documentation.

### Data Pipeline

```
[4 Google Sheets]
       │
       │  Google Apps Script (batch every 5 min)
       │
       ▼
POST /api/v1/payment-submission/start-session
       │  → Returns sessionId
       │
POST /api/v1/payment-submission/stage-data
       │  { sessionId, records: [...] }
       │  ← SyncBatchRequest schema validates here
       │
POST /api/v1/payment-submission/trigger-processing
       │  → Pushes job to BullMQ queue
       │
       ▼
 [BullMQ Worker: processPaymentSubmissionMigrationSession]
       │
       ▼
 processBatch(records)
       │  1. filterChangedRecords() — delta sync via Redis hash
       │  2. For each changed record:
       │     - Delete sheetName (staging-only field)
       │     - prisma.paymentSubmission.upsert()
       │
       ▼
 [PostgreSQL — payment_submission table]
```

---

## 10. Running the Project

### Prerequisites

- Node.js v18+
- npm

### Install

```bash
cd f:/backend/micro1/json-schema-showcase
npm install
```

### Commands

```bash
# Interactive demo — 5 chapters showing all JSON Schema capabilities
npm start
# or: node src/index.js

# Full test suite — 20 validation cases
npm test
# or: node src/tests/run-all.js
```

### Dependencies

| Package | Version | Purpose |
|---|---|---|
| `ajv` | `^8.17.1` | JSON Schema validator (Draft-07 / Draft-2019-09) |
| `ajv-formats` | `^3.0.1` | Adds format validators: uuid, email, date, uri, etc. |
| `ajv-errors` | `^3.0.0` | Adds `errorMessage` keyword for custom error messages |

No build step required — this is plain CommonJS Node.js.

### Expected output (test suite)

```
  ✅ Passed : 20
  ❌ Failed : 0
  📊 Score  : 20/20 (100%)
```

---

## 11. Common Errors & What They Mean

### `must match format "uuid"`

```
field: "/id"
message: must match format "uuid"
```

The `id` field is not a valid UUID v4. UUIDs follow the pattern `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx`. Example valid: `a1b2c3d4-0000-4000-8000-000000000001`.

---

### `must match pattern "^[0-9]{16}$"`

```
field: "/identityNumber"
message: must match pattern "^[0-9]{16}$"
```

The `identityNumber` (KTP) is not exactly 16 numeric characters. Common causes: 15 digits, 17 digits, contains dashes or letters.

---

### `must be equal to one of the allowed values`

```
field: "/source"
message: must be equal to one of the allowed values
```

An `enum` field received a value not in its list. Check the schema `enum` array for what values are accepted.

---

### `must have required property 'bankName'`

```
field: ""
message: must have required property 'bankName'
```

This error is triggered by the `if/then` conditional. `statusKyc` is `"Verified"` but `bankName` is missing. Note: `field: ""` means the error is at the root object level (not a nested field), because `required` errors always report at the containing object.

---

### `must NOT have more than 3 items`

```
field: "/emergencyContacts"
message: must NOT have more than 3 items
```

The `emergencyContacts` array has more than 3 items. Remove the excess contacts or split into separate records.

---

### `must be >= 0`

```
field: "/salaryInformation/basedSalary"
message: must be >= 0
```

`basedSalary` is a negative number. Salary values must be zero or positive.

---

### `must match format "email"`

```
field: "/email"
message: must match format "email"
```

The `email` field does not look like a valid email address. It must contain a local part, `@`, and a domain (e.g., `user@example.com`).

---

*End of Documentation — Didi Kurnia Rumapea*
