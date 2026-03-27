'use strict';

const validator = require('../validator');
const workerFixtures = require('./fixtures/worker.fixtures');
const paymentFixtures = require('./fixtures/payment-submission.fixtures');
const jobPartnerFixtures = require('./fixtures/job-partner.fixtures');

/**
 * Test suite runner.
 *
 * Each suite groups related validation checks. A "check" is a call to
 * validator.runCheck(label, schemaName, data, expectValid).
 *
 * The suite returns the number of passed and failed assertions.
 */

function runSuite(name, checks) {
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  SUITE: ${name}`);
  console.log(`${'═'.repeat(60)}`);

  let passed = 0;
  let failed = 0;

  for (const { label, schema, data, expectValid } of checks) {
    const ok = validator.runCheck(label, schema, data, expectValid);
    if (ok) passed++;
    else failed++;
  }

  const total = passed + failed;
  console.log(`\n  Result: ${passed}/${total} passed`);
  return { passed, failed };
}

// ─────────────────────────────────────────────
//  SUITE 1 — Worker Schema
// ─────────────────────────────────────────────
const workerSuite = runSuite('Worker Schema — Production workers table', [
  {
    label: 'Full valid worker with all optional fields',
    schema: 'worker',
    data: workerFixtures.validFull,
    expectValid: true,
  },
  {
    label: 'Minimal worker — only required id + identityNumber',
    schema: 'worker',
    data: workerFixtures.validMinimal,
    expectValid: true,
  },
  {
    label: 'KTP number too short (15 digits, must be 16)',
    schema: 'worker',
    data: workerFixtures.invalidKtpTooShort,
    expectValid: false,
  },
  {
    label: 'Invalid email format',
    schema: 'worker',
    data: workerFixtures.invalidEmail,
    expectValid: false,
  },
  {
    label: 'id is not a UUID',
    schema: 'worker',
    data: workerFixtures.invalidIdFormat,
    expectValid: false,
  },
  {
    label: 'bloodType "C+" not in enum [A, B, AB, O]',
    schema: 'worker',
    data: workerFixtures.invalidBloodType,
    expectValid: false,
  },
  {
    label: 'NPWP 14 digits — must be exactly 15',
    schema: 'worker',
    data: workerFixtures.invalidNpwpLength,
    expectValid: false,
  },
]);

// ─────────────────────────────────────────────
//  SUITE 2 — PaymentSubmission Schema
// ─────────────────────────────────────────────
const paymentSuite = runSuite('PaymentSubmission Schema — Google Sheets ingestion pipeline', [
  {
    label: 'Verified KYC with complete bank information',
    schema: 'payment-submission',
    data: paymentFixtures.validVerifiedWithBankInfo,
    expectValid: true,
  },
  {
    label: 'Pending KYC — bank fields not required',
    schema: 'payment-submission',
    data: paymentFixtures.validPendingNoBank,
    expectValid: true,
  },
  {
    label: 'Minimal record — only required id field',
    schema: 'payment-submission',
    data: paymentFixtures.validMinimal,
    expectValid: true,
  },
  {
    label: 'Conditional: Verified KYC but bankName/accountNumber missing',
    schema: 'payment-submission',
    data: paymentFixtures.invalidVerifiedMissingBank,
    expectValid: false,
  },
  {
    label: 'source enum violation — unknown sheet name',
    schema: 'payment-submission',
    data: paymentFixtures.invalidSource,
    expectValid: false,
  },
  {
    label: 'bankAccountNumber contains letters — pattern violation',
    schema: 'payment-submission',
    data: paymentFixtures.invalidBankAccountFormat,
    expectValid: false,
  },
  {
    label: 'identityNumber is 17 digits — pattern violation',
    schema: 'payment-submission',
    data: paymentFixtures.invalidIdentityTooLong,
    expectValid: false,
  },
]);

// ─────────────────────────────────────────────
//  SUITE 3 — JobPartner Schema
// ─────────────────────────────────────────────
const jobPartnerSuite = runSuite('JobPartner Schema — Deeply nested workforce entity', [
  {
    label: 'Full valid JobPartner with all 8 nested sub-objects',
    schema: 'job-partner',
    data: jobPartnerFixtures.validFull,
    expectValid: true,
  },
  {
    label: 'Minimal JobPartner — only required id',
    schema: 'job-partner',
    data: jobPartnerFixtures.validMinimal,
    expectValid: true,
  },
  {
    label: 'basedSalary is negative — minimum: 0 violation',
    schema: 'job-partner',
    data: jobPartnerFixtures.invalidNegativeSalary,
    expectValid: false,
  },
  {
    label: '4 emergency contacts — maxItems: 3 violation',
    schema: 'job-partner',
    data: jobPartnerFixtures.invalidTooManyEmergencyContacts,
    expectValid: false,
  },
  {
    label: 'employmentType "Freelance" not in enum',
    schema: 'job-partner',
    data: jobPartnerFixtures.invalidEmploymentType,
    expectValid: false,
  },
  {
    label: 'ptkpFunction "TK/5" not a valid PTKP status',
    schema: 'job-partner',
    data: jobPartnerFixtures.invalidPtkp,
    expectValid: false,
  },
]);

// ─────────────────────────────────────────────
//  FINAL TOTALS
// ─────────────────────────────────────────────
const totalPassed = workerSuite.passed + paymentSuite.passed + jobPartnerSuite.passed;
const totalFailed = workerSuite.failed + paymentSuite.failed + jobPartnerSuite.failed;
const total = totalPassed + totalFailed;

console.log(`\n${'═'.repeat(60)}`);
console.log(`  TOTAL RESULTS`);
console.log(`${'═'.repeat(60)}`);
console.log(`  ✅ Passed : ${totalPassed}`);
console.log(`  ❌ Failed : ${totalFailed}`);
console.log(`  📊 Score  : ${totalPassed}/${total} (${Math.round((totalPassed / total) * 100)}%)`);
console.log(`${'═'.repeat(60)}\n`);

if (totalFailed > 0) {
  process.exit(1);
}
