'use strict';

/**
 * JSON Schema Showcase — Main Entry Point
 *
 * Demonstrates real-world JSON Schema usage extracted from a production
 * NestJS workforce management API (myrobin-centralized-api).
 *
 * Authored by: Didi Kurnia Rumapea
 * GitHub:      https://github.com/didikurniap
 * Context:     micro1 Full-Stack Engineer (JSON Schema Developer) application
 *
 * This file runs an interactive demo showcasing 5 JSON Schema capabilities:
 *  1. Schema Registry & AJV v8 configuration
 *  2. Format validation (uuid, date, date-time, uri, email)
 *  3. Pattern matching (KTP 16-digit, NPWP 15-digit, Indonesian phone)
 *  4. Deeply nested $defs / $ref composition (JobPartner — 8 sub-schemas)
 *  5. Conditional validation with if/then/else (PaymentSubmission: KYC status)
 */

const validator = require('./validator');

// ─── ANSI helpers (chalk is ESM in v5+, using manual codes for CommonJS) ─────
const c = {
  bold:   (s) => `\x1b[1m${s}\x1b[0m`,
  cyan:   (s) => `\x1b[36m${s}\x1b[0m`,
  green:  (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  red:    (s) => `\x1b[31m${s}\x1b[0m`,
  dim:    (s) => `\x1b[2m${s}\x1b[0m`,
};

function header(title) {
  const line = '─'.repeat(62);
  console.log(`\n${c.cyan(line)}`);
  console.log(`  ${c.bold(c.cyan(title))}`);
  console.log(`${c.cyan(line)}`);
}

function section(num, title) {
  console.log(`\n  ${c.yellow(`[${num}]`)} ${c.bold(title)}`);
}

function show(label, result) {
  const icon = result.valid ? c.green('✅') : c.red('❌');
  console.log(`\n      ${icon} ${label}`);
  console.log(`         ${c.dim(result.summary)}`);
  if (result.errors) {
    result.errors.forEach((e) => {
      console.log(`         ${c.red('→')} ${c.bold(e.field)}: ${e.message}`);
    });
  }
}

// ─── BANNER ──────────────────────────────────────────────────────────────────
console.log(c.bold('\n  ╔══════════════════════════════════════════════════════════╗'));
console.log(c.bold('  ║         JSON SCHEMA DEVELOPER — SHOWCASE PROJECT         ║'));
console.log(c.bold('  ║        Didi Kurnia Rumapea  ·  myrobin-centralized-api   ║'));
console.log(c.bold('  ╚══════════════════════════════════════════════════════════╝'));

console.log(`
  This project demonstrates JSON Schema expertise using real production data
  models from a NestJS workforce management API deployed on Google Cloud Run.

  ${c.dim('Schemas:')}
  ${c.dim('  • Worker            → workers table (personal/tax/bank/documents)')}
  ${c.dim('  • PaymentSubmission → payment_submission table (Google Sheets → BullMQ)')}
  ${c.dim('  • JobPartner        → job_partners table (8 deeply nested sub-objects)')}
  ${c.dim('  • ActivityLog       → audit trail with discriminator-like oneOf')}
  ${c.dim('  • SyncBatchRequest  → API Gateway contract for ≤1000 record batches')}

  ${c.dim('Tech: AJV v8 · JSON Schema Draft-07 · ajv-formats · ajv-errors')}
`);

// ─── 1. SCHEMA REGISTRY ───────────────────────────────────────────────────────
header('DEMO 1 — Schema Registry & AJV Configuration');

console.log(`
  The SchemaValidator singleton loads all schemas on boot, mirrors NestJS
  DI pattern, and pre-compiles validators for zero overhead per request.

  Key AJV options used:
    allErrors: true     → collect ALL errors (not just first)
    coerceTypes: false  → strict type checking, no silent coercion
    useDefaults: true   → apply JSON Schema "default" values
    ajv-formats         → uuid, date, date-time, uri, email validation
    ajv-errors          → custom, human-readable error messages
`);

// ─── 2. FORMAT VALIDATION ─────────────────────────────────────────────────────
header('DEMO 2 — Format Validation (uuid, date, email, uri)');

section(2.1, 'Valid Worker — all formats correct');
show('UUID id, date birthdate, email, uri photoBankPassbook', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000001',
  identityNumber: '3201234567890001',
  email: 'didi@myrobin.id',
  bankInformation: {
    bankAccountNumber: '1234567890',
    photoBankPassbook: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/bank/passbook.jpg',
  },
  birthdate: '1995-06-15',
  createdAt: '2024-01-01T00:00:00.000Z',
}));

section(2.2, 'Invalid — email format, non-UUID id, bad date');
show('All three format violations at once (allErrors: true)', validator.validate('worker', {
  id: 'not-a-uuid',
  identityNumber: '3201234567890001',
  email: 'not-an-email',
  birthdate: '15-06-1995', // wrong format, must be YYYY-MM-DD
}));

// ─── 3. PATTERN MATCHING ──────────────────────────────────────────────────────
header('DEMO 3 — Pattern Validation (KTP, NPWP, Phone)');

section(3.1, 'Indonesian KTP — must be exactly 16 numeric digits');
show('Valid KTP: 3201234567890001', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000010',
  identityNumber: '3201234567890001',
}));

show('Invalid KTP: 15 digits', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000011',
  identityNumber: '320123456789000', // 15 digits
}));

show('Invalid KTP: contains letters', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000012',
  identityNumber: '3201X34567890001',
}));

section(3.2, 'Indonesian Phone — must start with +62, 62, or 0');
show('Valid: 081234567890', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000013',
  identityNumber: '3201234567890013',
  whatsappNumber: '081234567890',
}));

show('Invalid: starts with 7 (not +62/62/0)', validator.validate('worker', {
  id: 'a1b2c3d4-0000-4000-8000-000000000014',
  identityNumber: '3201234567890014',
  whatsappNumber: '7234567890', // invalid prefix
}));

// ─── 4. DEEPLY NESTED $DEFS / $REF ───────────────────────────────────────────
header('DEMO 4 — Deeply Nested $defs & $ref (JobPartner)');

console.log(`
  The JobPartner schema uses 8 nested $defs:
    PersonalInformation · EmploymentInformation · SalaryInformation
    BankInformation · TaxInformation · BpjsInformation
    EmergencyContact · Documents · CompletenessFlags

  Each sub-schema is referenced via "$ref": "#/$defs/SubSchemaName"
  and has its own additionalProperties: false for strict shape enforcement.
`);

section(4.1, 'Valid JobPartner — 8 fully populated nested objects');
show('All nested objects conform to their $defs', validator.validate('job-partner', {
  id: 'c3d4e5f6-0000-4000-8000-000000000020',
  personalInformation: {
    fullname: 'Sari Dewi',
    identityNumber: '3273056701980003',
    gender: 'Perempuan',
    religion: 'Islam',
    maritalStatus: 'Belum Menikah',
    lastEducation: 'S1',
  },
  employmentInformation: {
    companyName: 'PT MyRobin Indonesia',
    employmentType: 'PKWT',
    statusWorker: 'Aktif',
  },
  salaryInformation: {
    basedSalary: 3500000,
    transportationAllowance: 200000,
  },
  bpjsInformation: {
    bpjsKesStatus: 'Aktif',
    bpjsKesParticipation: 'Ya',
  },
  emergencyContacts: [
    { contactName: 'Ibu Sari', contactNumber: '081100001111', relationship: 'Orang Tua' },
  ],
}));

section(4.2, 'Invalid — deeply nested error (emergency contact #4 violates maxItems: 3)');
show('maxItems: 3 enforced on emergencyContacts array', validator.validate('job-partner', {
  id: 'c3d4e5f6-0000-4000-8000-000000000021',
  emergencyContacts: [
    { contactName: 'A', contactNumber: '081100000001', relationship: 'Orang Tua' },
    { contactName: 'B', contactNumber: '081100000002', relationship: 'Saudara' },
    { contactName: 'C', contactNumber: '081100000003', relationship: 'Teman' },
    { contactName: 'D', contactNumber: '081100000004', relationship: 'Lainnya' },
  ],
}));

// ─── 5. CONDITIONAL VALIDATION if/then/else ───────────────────────────────────
header('DEMO 5 — Conditional Validation: if/then/else (PaymentSubmission)');

console.log(`
  Business rule implemented as JSON Schema:
    IF statusKyc === "Verified"
    THEN bankName, bankAccountNumber, bankAccountName are REQUIRED

  This mirrors the KYC enforcement rule in the centralized API — a payment
  record marked Verified must always have complete bank data to be processed
  downstream in the BullMQ paymentSubmissionMigrationQueue.
`);

section(5.1, 'statusKyc = "Verified" WITH complete bank info → VALID');
show('Conditional passes — all required bank fields present', validator.validate('payment-submission', {
  id: 'b2c3d4e5-0000-4000-8000-000000000030',
  statusKyc: 'Verified',
  bankName: 'BCA',
  bankAccountNumber: '1234567890',
  bankAccountName: 'Sari Dewi',
  source: 'pengajuan_internal',
}));

section(5.2, 'statusKyc = "Verified" WITHOUT bank info → INVALID');
show('Conditional fails — bankName/bankAccountNumber/bankAccountName missing', validator.validate('payment-submission', {
  id: 'b2c3d4e5-0000-4000-8000-000000000031',
  statusKyc: 'Verified',
  // bank fields intentionally omitted
  source: 'pengajuan_ca',
}));

section(5.3, 'statusKyc = "Pending" WITHOUT bank info → VALID');
show('No condition triggered — bank fields are not required for Pending', validator.validate('payment-submission', {
  id: 'b2c3d4e5-0000-4000-8000-000000000032',
  statusKyc: 'Pending',
  source: 'pengajuan_spx',
}));

// ─── FOOTER ──────────────────────────────────────────────────────────────────
console.log('\n' + c.cyan('─'.repeat(62)));
console.log(c.bold('  Run `npm test` to execute the full 20-case test suite.'));
console.log(c.dim('  Schemas: src/schemas/   Fixtures: src/tests/fixtures/'));
console.log(c.cyan('─'.repeat(62)) + '\n');
