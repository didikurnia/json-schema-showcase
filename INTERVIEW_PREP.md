# micro1 Interview Prep — Didi Kurnia Rumapea
> ~43 minutes · speak or type · all answers tied to your actual project code

---

## TOPIC 1 — JSON Schema Design (Deeply Nested Schemas)

---

**Q: Walk me through how you structured your schemas. Why did you go with `$defs` and `$ref` instead of just inlining everything?**

> So basically, the `JobPartner` entity is one of the more complex ones I had to model — it has 8 sub-objects: personal info, employment, salary, bank, tax, BPJS insurance, documents, and emergency contacts. If I had inlined all of that into one giant schema object, it would've been almost unreadable and really hard to maintain.
>
> What I did instead was define each sub-object under `$defs` — like `PersonalInformation`, `SalaryInformation`, `BpjsInformation` — and then reference them from the main properties using `"$ref": "#/$defs/PersonalInformation"`. This keeps each chunk self-contained and lets AJV resolve the references at compile time. It also means if I need to update, say, the tax rules, I only touch `TaxInformation` in one place and it reflects everywhere it's referenced.

---

**Q: How many levels deep does your nesting go, and did you hit any issues with it?**

> The `JobPartner` schema is probably the deepest — you have the root object, then a sub-object like `employmentInformation`, and inside that you have fields like `employmentType` with an enum `["PKWT", "PKWTT", "Kontrak", "Magang"]`. So it's about 2–3 levels deep structurally, but the `$defs` system makes AJV flatten all of that for validation.
>
> One thing I was careful about was setting `additionalProperties: false` on every single sub-object. Without that, you can send unknown fields and they just slip through — which can be a real problem if upstream systems are sending garbage data or if a field got renamed and nobody noticed.

---

**Q: Why did you use Draft-07 instead of Draft-2019-09 or Draft-2020-12?**

> Honestly, Draft-07 is still the most widely supported and the one most libraries stabilized around. AJV v8 does support 2019-09, but I kept it on 07 for this project because it's what the production NestJS environment was running and I didn't want to introduce compatibility drift. The features I needed — `$defs`, `$ref`, `if/then/else`, `format`, `pattern` — are all available in 07, so there was no reason to bump it.

---

**Q: In your `SyncBatchRequest` schema, the `records` array references another schema file. How does that cross-schema `$ref` work?**

> In the `SyncBatchRequest` schema, the `records.items` has `"$ref": "payment-submission.schema.json"`. This works because when I set up the AJV instance in `validator.js`, I call `ajv.addSchema()` for every schema file before any validation happens. AJV builds an internal registry keyed by `$id`, so when it resolves that relative `$ref` it looks it up by the registered ID. That's why the load order in `_loadSchemas()` matters — leaf schemas have to be registered first, before anything that references them.

---

**Q: What does `additionalProperties: false` actually protect you from in practice?**

> It protects you from "ghost fields" — when a payload contains fields the schema doesn't know about. In a workforce API context, that matters a lot. Say someone sends a `password` field or a `adminOverride` flag inside a worker payload. Without `additionalProperties: false`, that just passes through and potentially gets persisted. With it, AJV throws an error immediately. It's a form of defense-in-depth: the schema acts as a strict contract, not just a soft hint.

---

## TOPIC 2 — Data Validation & Integrity Rules Within Schemas

---

**Q: How did you enforce the KYC business rule — that a Verified payment must have bank info?**

> That one uses `if/then/else` in the `PaymentSubmission` schema. The `if` condition checks whether `statusKyc` equals the string `"Verified"`. If that's true, the `then` block kicks in and marks `bankName`, `bankAccountNumber`, and `bankAccountName` as `required`. If it's anything else — `Pending`, `Rejected`, `null` — the `else` block is empty, so bank fields are optional.
>
> In the test suite, I have a case where the status is `Verified` but bank fields are missing — it throws 4 errors: one for each missing required field, plus one saying it didn't match the `then` schema. And conversely, a `Pending` record with no bank info passes cleanly.
>
> This mirrors the real enforcement logic in the BullMQ payment migration queue — before a job gets pushed, it validates KYC status, and if it's Verified without bank data, the job fails and logs to the activity trail.

---

**Q: Talk me through the Indonesian-specific patterns you validated — KTP, NPWP, phone.**

> Sure. KTP is the national ID card and it's always exactly 16 numeric digits — the pattern is `^[0-9]{16}$`. NPWP is the tax number, exactly 15 digits — `^[0-9]{15}$`. And for phone/WhatsApp numbers, Indonesian numbers always start with `+62`, `62`, or `0`, followed by 8 to 13 more digits, so the pattern is `^(\+62|62|0)[0-9]{8,13}$`.
>
> These aren't arbitrary constraints — they come from actual Indonesian government formats. Getting KTP wrong means you can't match a worker to government databases for BPJS or tax purposes. A 15-digit KTP or a 14-digit NPWP are real data quality issues I've seen in production.

---

**Q: What's the difference in how you handled `numberOfChildren` between `Worker` and `JobPartner`?**

> Good one. In the `Worker` schema, `numberOfChildren` is typed as `["string", "null"]` — that's a legacy decision because the original workers table stored it as a varchar for historical reasons. In `JobPartner` it's typed as `["integer", "null"]` with `minimum: 0` and `maximum: 20`. The JobPartner model was designed later, so we had the chance to be stricter. It's one of those real-world schema evolution situations where you can't always have a clean model from day one.

---

**Q: How does `allErrors: true` in your AJV config change the validation behavior?**

> By default AJV stops at the first error it finds. With `allErrors: true`, it keeps going and collects everything. So if someone sends a worker payload with a bad email, a non-UUID id, and a 15-digit KTP all at once, you get three errors back in one shot instead of having to fix them one by one and resubmit. From a developer experience standpoint that's huge — you can see the full picture of what's wrong in one response.

---

**Q: Why did you set `coerceTypes: false`?**

> Because silent type coercion hides real bugs. If someone sends `"bankAccountNumber": 1234567890` as a number instead of a string, with `coerceTypes: true` AJV would just quietly convert it and let it pass. But you've now accepted data that doesn't match your contract. In a payment pipeline, that kind of silent coercion can cause downstream failures that are really hard to trace. So I want it to fail loudly — the caller should send the right type in the first place.

---

**Q: What does the `ActivityLog` schema's conditional rule enforce?**

> The `ActivityLog` schema uses `if/then` to enforce that whenever the action is `"update"`, both `entityId` and `beforeData` must be present — and `beforeData` can't be null. The idea is that for an update operation, you need to know what entity was changed and what it looked like before the change. For a `create` or `sync` action, `beforeData` doesn't make sense, so it's optional. It's an audit integrity rule — you can't have an update record with no before-snapshot because then the audit trail is useless.

---

## TOPIC 3 — Document/PDF Analysis to Data Modeling

---

**Q: Have you ever had to turn a physical document or PDF into a data model? Walk me through your process.**

> Yeah, in the MyRobin context a lot of our data models came from real Indonesian government documents — KTP cards, BPJS cards, NPWP certificates, and bank passbooks. The process is basically: read the document, identify every distinct piece of information on it, figure out the data type and format constraints for each field, then decide which are required vs optional.
>
> Take the KTP card as an example. It has: NIK (16-digit national ID), full name, birth place + date, gender, blood type, address, religion, marital status, occupation, nationality, and expiry date. When I modeled the `Worker` schema, almost all of those fields are there. The `identityNumber` maps to NIK with the `^[0-9]{16}$` pattern. `birthdate` uses ISO `date` format even though KTPs show it as `DD-MM-YYYY` — so there's also a transformation step involved before it hits the schema.

---

**Q: What about BPJS cards — how did you model that?**

> BPJS cards come in two types — BPJS Ketenagakerjaan (employment/work insurance) and BPJS Kesehatan (health insurance). Each has its own card number. So in the `BpjsInformation` sub-schema inside `JobPartner`, I have separate fields: `bpjsTkNumber` for Ketenagakerjaan and `bpjsKesNumber` for Kesehatan. Then there are status flags: `bpjsKesStatus` — either `"Aktif"` or `"Tidak Aktif"` — and `bpjsKesParticipation` which is a yes/no for whether the worker is enrolled. That came directly from reading the BPJS enrollment form structure.

---

**Q: What's the hardest part of converting a document into a reliable schema?**

> The hardest part is handling the "optional but contextually required" situations. Documents often have fields that look optional but actually depend on other fields being present. Like NPWP — if a worker is subject to Indonesian income tax, NPWP is required. But for workers below the tax threshold, they might not have one. You can't just mark it `required: true` globally because that breaks valid cases. That's where `if/then/else` becomes really important — you encode those business rules into the schema itself rather than relying on application code.
>
> Another tricky part is when the same document field means different things in different contexts. The `source` field in `PaymentSubmission` is a good example — it's an enum of Google Sheet names that was only added in migration `20250327`. Before that migration, older records don't have it. So the field is always optional in the schema, but the codebase uses it for analytics and audit, and newer records should always have it.

---

**Q: How do you handle document photos in your data model?**

> All document photos — KTP photo, KK photo, bank passbook, NPWP, SIM, SKCK — are stored as S3 URLs and typed as `format: uri` in the schema. So the schema validates that the value is a valid URI, not that the document itself is valid or that the file actually exists. The actual document verification — OCR, liveness checks, identity matching — happens in a separate KYC service. The schema just ensures the URL shape is correct before it gets persisted.

---

## TOPIC 4 — API Contracts & API Gateway Collaboration

---

**Q: How does your `SyncBatchRequest` schema function as an API contract?**

> It's basically the gate for the `/api/v1/payment-submission/sync` endpoint. Before any record touches the queue or the database, the entire batch payload has to pass this schema. It validates: the `sessionId` must be present (it's tied to a Redis session started by `/start-session`), `syncTimestamp` must be a valid ISO datetime, `editedBy` must be a non-empty string (the Google account email), and `records` must be an array of 1 to 1000 items where each item matches the `PaymentSubmission` schema.
>
> The 1000-record cap exists because of BullMQ job size limits — pushing a job with 5000 records would hit memory limits in the queue. That constraint is encoded directly in `maxItems: 1000` so the API contract itself rejects oversized batches before they ever get queued.

---

**Q: How do you think about schema-first API design vs code-first?**

> Schema-first means you define the contract before writing any implementation code. It's what I did here — I wrote out all the JSON Schemas based on the database models and business rules, then built the validator around them. The advantage is that the schemas become the single source of truth. Frontend, the Google Apps Script calling the sync endpoint, and the backend all agree on what a valid payload looks like.
>
> Code-first means you write the code and then generate documentation or types from it. It's faster to get started but the schema tends to drift from reality over time because developers change code without updating the schema.

---

**Q: If an API Gateway sits in front of your service, how does JSON Schema validation fit in?**

> At the gateway layer you typically want to do a fast, lightweight check — is this the right shape? Does it have the required fields? Is the auth header present? You don't want heavy business logic at the gateway because it needs to be stateless and fast.
>
> Then at the service layer you do deeper validation — the stuff that requires context, like "is this `sessionId` a valid Redis key" or "does this KYC status allow missing bank info." JSON Schema is really good for the gateway layer because it's declarative, stateless, and AJV compiles the validators to optimized functions that run extremely fast. In the NestJS setup, the pipe that runs the schema validation fires before any controller logic, which is the equivalent of gateway-layer filtering.

---

**Q: The `source` field in `PaymentSubmission` was added in migration `20250327`. How do you handle schema evolution without breaking existing clients?**

> By keeping `source` optional — it's not in the `required` array. So older records that predate the migration field just don't have it, and they still pass validation. New records from the updated Google Apps Scripts include it. Over time you might add it to `required` once you're confident all clients are updated, but you'd do that in a deliberate versioned migration, not a surprise breaking change.
>
> If a breaking change is unavoidable, you'd version the schema — `v2.schema.json` — and the API Gateway would route based on a header like `X-API-Version` or the URL path, so old clients hit the v1 endpoint and new ones hit v2.

---

**Q: You have `additionalProperties: true` on `PaymentSubmission` but `false` on `Worker`. Why the difference?**

> `PaymentSubmission` is ingested from Google Sheets via Google Apps Script. Sheets can have extra columns that don't map to schema fields — things like temporary staging columns, sheet-specific metadata, or fields that vary per sheet tab. Locking it with `additionalProperties: false` would break the ingestion every time a sheet got a new column. So it's intentionally permissive on the way in.
>
> `Worker` on the other hand is a clean internal model — only my own services write to it. I have full control over the payload shape, so I can enforce strictness and immediately catch if something unexpected is being sent.

---

## TOPIC 5 — Security: JWT and Secure Data Handling

---

**Q: How would JWT authentication fit into the API this schema project represents?**

> In the NestJS centralized API, the `/api/v1/payment-submission/sync` endpoint — which the `SyncBatchRequest` schema models — would be protected by a JWT guard. The Google Apps Script includes a JWT in the `Authorization: Bearer <token>` header. The gateway or NestJS auth guard validates the token signature, checks expiry, and extracts the payload — typically something like `{ sub: "user-uuid", email: "ops@myrobin.id", role: "sync-agent" }`.
>
> Only after that check passes does the request even reach the schema validation layer. So JWT handles "who are you and are you allowed in" — authentication and coarse authorization — while the JSON Schema handles "is what you're sending actually valid."

---

**Q: What sensitive data is in these schemas and how should it be handled?**

> There's quite a bit of PII here. The `Worker` schema has: full name, national ID number (KTP — 16 digits that can identify a person across government systems), date of birth, phone number, email, home address, mother's name (often used as a security question), bank account number, and NPWP tax number. On top of that, the `documents` sub-object stores S3 URLs pointing to photos of identity documents.
>
> For handling: these fields should be encrypted at rest — KTP, bank account number, NPWP are the most sensitive. In transit, only HTTPS. The S3 URLs should be pre-signed with short expiry — not public — so you can't just share the link and have someone view a KTP photo indefinitely. And in logs, these fields should be masked or omitted entirely. You don't want a KTP number showing up in a Datadog log stream.

---

**Q: The `editedBy` field in `SyncBatchRequest` is just a string — isn't that easy to fake?**

> Yes, exactly. By itself `editedBy` is just metadata — it's whatever the Google Apps Script sends. It's useful for audit trail readability, but it's not an authentication mechanism. The actual authentication is the JWT. So the flow is: the JWT proves identity at the auth layer, and then `editedBy` from the JWT claims gets trusted and stored as the audit actor. If you let the client send whatever they want as `editedBy` without cross-checking it against the JWT `email` claim, that's a trust problem — the audit trail can be spoofed. The right implementation is: extract `editedBy` from the verified JWT payload server-side, don't trust the value in the request body.

---

**Q: How do you make sure the bank account number in your schema is safe from injection or abuse?**

> The pattern `^[0-9]{8,20}$` already limits it to digits only, between 8 and 20 characters. That rules out SQL injection, XSS payloads, or any non-numeric content. Combined with `coerceTypes: false`, the value must actually arrive as a string type — not a number, not null, not an object. And `additionalProperties: false` on the `BankInformation` sub-schema means you can't sneak in extra fields alongside it.
>
> Beyond schema-level protection, in the service layer the bank account number should be parameterized in any DB queries — never string-concatenated. That's standard SQL injection protection, and JSON Schema validation doesn't replace it, it just adds an early layer before data reaches the query.

---

**Q: What would you do if a worker's identity number (KTP) needed to be updated — say they got a new card?**

> That's exactly the kind of operation the `ActivityLog` schema is designed to capture. The update flow would: capture `beforeData` — the full worker snapshot before the change — then apply the update, then write an `ActivityLog` entry with `action: "update"`, `table: "worker"`, `entityId` set to the old KTP number, and `beforeData` containing the pre-change snapshot. The `if/then` rule in the `ActivityLog` schema enforces that `beforeData` must be present and non-null for any `update` action, so you can't accidentally create an audit record without the before-state.
>
> From a security angle, KTP changes should also trigger re-verification — you'd reset the `statusMitraKyc` back to `"Pending"` until the new identity is re-verified, because the old KYC verification is no longer valid for a different ID number.

---

## Quick Reference — Your Schemas at a Glance

| Schema | Key Constraint | AJV Feature Used |
|---|---|---|
| `Worker` | KTP = 16 digits, NPWP = 15 digits | `pattern`, `format: uuid/email/date/uri` |
| `PaymentSubmission` | Verified KYC → bank fields required | `if/then/else` |
| `JobPartner` | 8 nested sub-objects, salary ≥ 0 | `$defs`, `$ref`, `minimum` |
| `ActivityLog` | update action → beforeData required | `if/then`, `not: null` |
| `SyncBatchRequest` | 1–1000 records, cross-schema `$ref` | `$ref` to external schema, `maxItems` |

---

## What to Say If You Go Blank

- **"In my schema, I handled this by..."** — always anchor to your actual code
- **"The reason I chose X over Y was..."** — interviewers love rationale
- **"In production this would also need..."** — shows you think beyond the demo
- **"That's a good edge case — in my current schema I handled the related case of..."** — redirects to what you know
