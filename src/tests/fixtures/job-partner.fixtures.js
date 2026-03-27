'use strict';

/**
 * Test fixtures for the deeply nested JobPartner schema.
 *
 * JobPartner is the most complex entity — it models the full mitra employee
 * lifecycle with 8 nested sub-objects and 3 emergency contacts.
 */

module.exports = {
  /**
   * A fully populated, valid JobPartner record.
   * Mirrors data that would arrive from the Fountain ATS integration or
   * direct centralize-api sync.
   */
  validFull: {
    id: 'c3d4e5f6-0000-4000-8000-000000000001',
    mitraCode: 'MITRA-SPX-00123',
    clientMitraId: 'SPX-EMP-9901',
    userId: 'usr_abc123',
    personalInformation: {
      fullname: 'Hendra Gunawan',
      identityNumber: '3273012501900001',
      kkNumber: '3273012501900001',
      whatsappNumber: '+6281234509876',
      email: 'hendra.gunawan@myrobin.id',
      address: 'Jl. Kebon Jeruk No.5, Jakarta Barat 11530',
      birthplace: 'Bandung',
      birthdate: '1990-01-25',
      bloodType: 'A',
      religion: 'Kristen',
      gender: 'Laki-laki',
      maritalStatus: 'Menikah',
      numberOfChildren: 1,
      motherName: 'Yuli Astuti',
      lastEducation: 'S1',
    },
    employmentInformation: {
      companyName: 'PT MyRobin Indonesia',
      officeName: 'Gudang Shopee Express Bandung',
      roleName: 'Picker & Packer',
      joinDate: '2023-05-01T00:00:00.000Z',
      endDate: '2024-04-30T00:00:00.000Z',
      contractDuration: '1 Tahun',
      employmentType: 'PKWT',
      statusWorker: 'Aktif',
      resignDate: null,
      resignReason: null,
      statusRenew: null,
      previousCompany: 'PT Logistik Maju',
      previousCompanyContactName: 'Pak Budi',
      previousCompanyContactNumber: '0217890123',
    },
    salaryInformation: {
      basedSalary: 4000000,
      positionAllowance: 500000,
      transportationAllowance: 300000,
      otherAllowance: null,
    },
    bankInformation: {
      bankName: 'BNI',
      bankAccountNumber: '01234567890',
      bankAccountName: 'Hendra Gunawan',
      photoBankPassbook: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/bank/hendra-bni.jpg',
    },
    taxInformation: {
      ptkpManual: 'K/1',
      ptkpFunction: 'K/1',
      npwpNumber: '987654321098765',
      dataTaxCompletenessNpwp: 'Ada',
      photoNpwp: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/npwp/hendra.jpg',
    },
    bpjsInformation: {
      bpjsTkNumber: 'TK123456789',
      bpjsKesNumber: 'KES987654321',
      bpjsKesStatus: 'Aktif',
      bpjsKesParticipation: 'Ya',
      bpjsKesParticipationReason: null,
    },
    emergencyContacts: [
      {
        contactName: 'Yuli Astuti',
        contactNumber: '081200001111',
        relationship: 'Orang Tua',
      },
      {
        contactName: 'Dinda Gunawan',
        contactNumber: '081200002222',
        relationship: 'Suami/Istri',
      },
    ],
    documents: {
      photoKtp: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/ktp/hendra.jpg',
      photoKk: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/kk/hendra.jpg',
      photoSim: 'https://s3.ap-southeast-1.amazonaws.com/myrobin-bucket/sim/hendra.jpg',
      photoVaccineCertificate: null,
      photoSkck: null,
      photoDomicileCertificate: null,
      drugFreeCertificate: null,
      healthCertificate: null,
      employmentCertificate: null,
    },
    completenessFlags: {
      dataFraudCompleteness: 'Lengkap',
      dataPaymentCompleteness: 'Lengkap',
      dateUpdateFraud: '2025-01-10',
      dateUpdatePayment: '2025-01-10',
      dateUpdateTax: '2025-01-10',
    },
    createdAt: '2023-05-01T07:00:00.000Z',
    updatedAt: '2025-03-15T12:00:00.000Z',
    deletedAt: null,
  },

  /**
   * Minimal valid JobPartner — only id required.
   */
  validMinimal: {
    id: 'c3d4e5f6-0000-4000-8000-000000000002',
  },

  /**
   * INVALID: basedSalary is negative — minimum: 0
   */
  invalidNegativeSalary: {
    id: 'c3d4e5f6-0000-4000-8000-000000000003',
    salaryInformation: {
      basedSalary: -5000,
    },
  },

  /**
   * INVALID: emergencyContacts has 4 items — maxItems: 3
   */
  invalidTooManyEmergencyContacts: {
    id: 'c3d4e5f6-0000-4000-8000-000000000004',
    emergencyContacts: [
      { contactName: 'A', contactNumber: '081100000001', relationship: 'Orang Tua' },
      { contactName: 'B', contactNumber: '081100000002', relationship: 'Saudara' },
      { contactName: 'C', contactNumber: '081100000003', relationship: 'Teman' },
      { contactName: 'D', contactNumber: '081100000004', relationship: 'Lainnya' }, // 4th — not allowed
    ],
  },

  /**
   * INVALID: employmentType not in enum
   */
  invalidEmploymentType: {
    id: 'c3d4e5f6-0000-4000-8000-000000000005',
    employmentInformation: {
      employmentType: 'Freelance', // not in ["PKWT","PKWTT","Kontrak","Magang",null]
    },
  },

  /**
   * INVALID: ptkpFunction not in enum
   */
  invalidPtkp: {
    id: 'c3d4e5f6-0000-4000-8000-000000000006',
    taxInformation: {
      ptkpFunction: 'TK/5', // not valid
    },
  },
};
