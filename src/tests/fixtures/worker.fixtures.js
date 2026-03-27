'use strict';

/**
 * Test fixtures for the Worker schema.
 *
 * These represent real data shapes from the myrobin-centralized-api `workers` table.
 * The schema is derived from: prisma/schema.prisma > model Worker
 */

module.exports = {
  /**
   * A fully valid worker record with all optional fields populated.
   * Matches data coming from the centralize sync endpoint.
   */
  validFull: {
    id: 'a1b2c3d4-0000-4000-8000-000000000001',
    fullname: 'Budi Santoso',
    identityNumber: '3201234567890001',
    birthplace: 'Bogor',
    birthdate: '1995-06-15',
    bloodType: 'O',
    religion: 'Islam',
    gender: 'Laki-laki',
    maritalStatus: 'Menikah',
    numberOfChildren: '2',
    motherName: 'Siti Aminah',
    whatsappNumber: '081234567890',
    email: 'budi.santoso@email.com',
    address: 'Jl. Raya Bogor No.12, Bogor Utara, Jawa Barat',
    emergencyContacts: [
      {
        contactNumber: '081298765432',
        contactName: 'Siti Aminah',
        relationship: 'Orang Tua',
      },
    ],
    bankInformation: {
      bankName: 'BCA',
      bankAccountNumber: '1234567890',
      bankAccountName: 'Budi Santoso',
      photoBankPassbook: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/bank/budi-passbook.jpg',
    },
    taxInformation: {
      ptkpFunction: 'K/2',
      npwpNumber: '123456789012345',
      dataTaxCompletenessNpwp: 'Ada',
      dataTaxCompletenessBpjs: 'Ada',
    },
    documents: {
      photoKtp: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/ktp/budi-ktp.jpg',
      photoKk: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/kk/budi-kk.jpg',
    },
    dataFraudCompleteness: 'Lengkap',
    dataPaymentCompleteness: 'Lengkap',
    statusMitraKyc: 'Verified',
    kkNumber: '3201234567890001',
    createdAt: '2024-01-15T08:00:00.000Z',
    updatedAt: '2025-03-20T14:30:00.000Z',
    deletedAt: null,
  },

  /**
   * Minimal valid worker — only required fields.
   */
  validMinimal: {
    id: 'a1b2c3d4-0000-4000-8000-000000000002',
    identityNumber: '3201234567890002',
  },

  /**
   * INVALID: identityNumber is only 15 digits — violates pattern ^[0-9]{16}$
   */
  invalidKtpTooShort: {
    id: 'a1b2c3d4-0000-4000-8000-000000000003',
    identityNumber: '320123456789000', // 15 digits
  },

  /**
   * INVALID: email format is wrong
   */
  invalidEmail: {
    id: 'a1b2c3d4-0000-4000-8000-000000000004',
    identityNumber: '3201234567890004',
    email: 'not-an-email-address',
  },

  /**
   * INVALID: id is not a UUID
   */
  invalidIdFormat: {
    id: 'not-a-uuid',
    identityNumber: '3201234567890005',
  },

  /**
   * INVALID: bloodType has value not in enum
   */
  invalidBloodType: {
    id: 'a1b2c3d4-0000-4000-8000-000000000006',
    identityNumber: '3201234567890006',
    bloodType: 'C+', // not in ["A","B","AB","O",null]
  },

  /**
   * INVALID: npwpNumber is 14 digits — must be exactly 15
   */
  invalidNpwpLength: {
    id: 'a1b2c3d4-0000-4000-8000-000000000007',
    identityNumber: '3201234567890007',
    taxInformation: {
      npwpNumber: '12345678901234', // 14 digits
    },
  },
};
