'use strict';

/**
 * Test fixtures for the PaymentSubmission schema.
 *
 * These represent records ingested from multiple Google Sheets sources
 * via Google Apps Script -> centralized API pipeline.
 *
 * Key feature tested: conditional validation (if statusKyc==="Verified" then bank fields required)
 */

module.exports = {
  /**
   * A valid record from the 'pengajuan_spx' sheet with Verified KYC.
   * Bank fields are all present (required when statusKyc = Verified).
   */
  validVerifiedWithBankInfo: {
    id: 'b2c3d4e5-0000-4000-8000-000000000001',
    timestamp: '2025-03-25T09:00:00.000Z',
    fullname: 'Rina Wulandari',
    identityNumber: '3174056703940002',
    phoneNumber: '081311223344',
    project: 'Shopee Express',
    bankName: 'Mandiri',
    bankAccountNumber: '1230004567890',
    bankAccountName: 'Rina Wulandari',
    photoBankPassbook: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/payment/rina-passbook.jpg',
    statusKyc: 'Verified',
    statusUpdate: 'Sudah diproses',
    dateUpdated: '2025-03-26',
    source: 'pengajuan_spx',
    createdAt: '2025-03-25T09:00:00.000Z',
    updatedAt: '2025-03-26T10:00:00.000Z',
  },

  /**
   * Valid record with Pending KYC — bank fields are optional, not required.
   */
  validPendingNoBank: {
    id: 'b2c3d4e5-0000-4000-8000-000000000002',
    identityNumber: '3174056703940003',
    fullname: 'Agus Pratama',
    source: 'pengajuan_internal',
    statusKyc: 'Pending',
  },

  /**
   * Valid record from 'pengajuan_ca' source — only required `id` field.
   */
  validMinimal: {
    id: 'b2c3d4e5-0000-4000-8000-000000000003',
    source: 'pengajuan_ca',
  },

  /**
   * INVALID: statusKyc = "Verified" but bankName is missing.
   * The `if/then` conditional in the schema requires bank fields when KYC is Verified.
   */
  invalidVerifiedMissingBank: {
    id: 'b2c3d4e5-0000-4000-8000-000000000004',
    identityNumber: '3174056703940004',
    fullname: 'Dewi Lestari',
    statusKyc: 'Verified',
    // bankName, bankAccountNumber, bankAccountName are MISSING
    source: 'pengajuan_nonspx',
  },

  /**
   * INVALID: source value not in the allowed enum
   */
  invalidSource: {
    id: 'b2c3d4e5-0000-4000-8000-000000000005',
    source: 'pengajuan_unknown_sheet', // not in enum
  },

  /**
   * INVALID: bankAccountNumber contains letters — must match ^[0-9]{8,20}$
   */
  invalidBankAccountFormat: {
    id: 'b2c3d4e5-0000-4000-8000-000000000006',
    bankAccountNumber: 'BCA-1234567', // letters not allowed
    source: 'pengajuan_ca',
  },

  /**
   * INVALID: identityNumber is 17 digits instead of 16
   */
  invalidIdentityTooLong: {
    id: 'b2c3d4e5-0000-4000-8000-000000000007',
    identityNumber: '31740567039400021', // 17 digits
    source: 'pengajuan_internal',
  },
};
