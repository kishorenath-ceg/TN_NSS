import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcryptjs'
import { config } from './config.js'
import { db, initDatabase, resetLocalDbForSeed } from './db/repository.js'
import type {
  IActivityReport,
  IDocumentSubmission,
  INewsItem,
  ISiteConfig,
  ISpecialCamp,
  IUnit,
  IUser,
  IVolunteer,
} from './models/schemas.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const distSeedPath = path.resolve(__dirname, './data/masterUnitsSeed.json')
const srcSeedPath = path.resolve(__dirname, '../src/data/masterUnitsSeed.json')
const SEED_JSON_PATH = fs.existsSync(distSeedPath) ? distSeedPath : srcSeedPath

interface RawSeedUnit {
  unitCode: string
  unitNumber: number
  totalUnitsInCollege: number
  collegeName: string
  displayUnitName: string
  tneaCode: string
  region: string
  district: string
  address: string
  pfmsCode: string
  zbsaAccount: string
  ifscCode: string
  bankBranch: string
  poName: string
  poEmail: string
  poPhone: string
  poTrained: string
  principalName: string
  unitType: 'FU' | 'SFU'
  adoptedVillage: string
  enrolledTotal: number
  campStrength: number
  enrollmentSummary: {
    maleOC: number
    femaleOC: number
    maleSC: number
    femaleSC: number
    maleST: number
    femaleST: number
  }
  grantReceived: number
}

const SAMPLE_NAMES = [
  ['Aravindhan K', 'Male', 'OC', 'O+', 'CSE', '2nd Year'],
  ['Divya Bharathi S', 'Female', 'OBC', 'A+', 'ECE', '2nd Year'],
  ['Karthikeyan M', 'Male', 'SC', 'B+', 'MECH', '3rd Year'],
  ['Nandhini R', 'Female', 'BC', 'AB+', 'IT', '2nd Year'],
  ['Praveen Kumar V', 'Male', 'MBC', 'O-', 'CIVIL', '2nd Year'],
  ['Harini Priya T', 'Female', 'OC', 'B+', 'EEE', '3rd Year'],
  ['Surya Narayanan P', 'Male', 'OBC', 'A+', 'CSE', '2nd Year'],
  ['Keerthana D', 'Female', 'SC', 'O+', 'BIOTECH', '2nd Year'],
  ['Vigneshwaran G', 'Male', 'BC', 'B-', 'MECH', '2nd Year'],
  ['Aishwarya Lakshmi N', 'Female', 'ST', 'A+', 'IT', '3rd Year'],
] as const

export async function runSeed(force = false): Promise<{ units: number; users: number }> {
  const existingUnits = await db.countUnits()
  const existingUsers = await db.countUsers()
  if (!force && existingUnits > 0 && existingUsers > 0) {
    return { units: existingUnits, users: existingUsers }
  }

  if (force) {
    resetLocalDbForSeed()
  }

  const raw = JSON.parse(fs.readFileSync(SEED_JSON_PATH, 'utf-8')) as {
    units: RawSeedUnit[]
  }

  const masterHash = await bcrypt.hash(config.demoMasterPassword, 8)
  const sharedUnitHash = await bcrypt.hash(config.demoUnitPassword, 6)

  const featuredVerifiedCodes = new Set([
    '202411001',
    '202411002',
    '202411003',
    '202411013',
    '202411016',
    '202412001',
    '202412015',
    '202413001',
    '202414001',
    '202415004',
  ])

  const unitsPayload: Array<Omit<IUnit, '_id' | 'updatedAt'>> = raw.units.map((u, idx) => {
    const isVerified = featuredVerifiedCodes.has(u.unitCode) || idx % 5 === 0
    const isRevision = !isVerified && idx % 17 === 0
    return {
      ...u,
      verificationStatus: isVerified
        ? 'verified'
        : isRevision
          ? 'changes_requested'
          : 'pending',
      masterRemarks: isVerified
        ? 'Verified by State NSS Cell, Anna University.'
        : isRevision
          ? 'Please attach signed PFMS Stamped Receipt & updated volunteer UMIS numbers.'
          : '',
      verifiedAt: isVerified ? '2026-11-28T10:30:00.000Z' : undefined,
      verifiedBy: isVerified ? 'State NSS Coordinator, Anna University' : undefined,
    }
  })

  const usersPayload: Array<Omit<IUser, '_id' | 'createdAt'>> = [
    {
      email: config.demoMasterEmail,
      passwordHash: masterHash,
      role: 'master',
      name: 'Dr. NSS Programme Coordinator (Tamil Nadu / Anna University)',
      designation: 'Master Coordinator — State NSS Cell, Anna University',
    },
    ...unitsPayload.map((u) => ({
      email: u.poEmail,
      passwordHash: sharedUnitHash,
      role: 'unit' as const,
      unitCode: u.unitCode,
      name: u.poName,
      designation: `Programme Officer · ${u.displayUnitName}`,
    })),
  ]

  await db.insertUnits(unitsPayload)
  await db.insertUsers(usersPayload)

  // Seed Volunteers for key showcase units across all 5 regions
  const showcaseUnits = unitsPayload.filter((u, idx) => featuredVerifiedCodes.has(u.unitCode) || idx < 18)
  const volunteersPayload: Array<Omit<IVolunteer, '_id' | 'createdAt'>> = []
  let globalCertCounter = 202600000
  for (const unit of showcaseUnits) {
    const isVerified = unit.verificationStatus === 'verified'
    SAMPLE_NAMES.forEach(([name, gender, community, bloodGroup, branch, yearOfStudy], idx) => {
      if (isVerified) globalCertCounter += 1
      volunteersPayload.push({
        unitCode: unit.unitCode,
        academicYear: '2025-26',
        sNo: idx + 1,
        name,
        registerNumber: `${unit.tneaCode.padStart(4, '2')}24${String(101 + idx)}`,
        yearOfStudy,
        branch: `B.E. ${branch}`,
        dob: `2005-0${(idx % 9) + 1}-${10 + idx}`,
        umisNumber: `UMIS2025${unit.unitCode.slice(-4)}${String(idx + 1).padStart(2, '0')}`,
        gender,
        community,
        minority: idx === 7 ? 'Yes' : 'No',
        bloodGroup,
        aadhaarMasked: `XXXX-XXXX-${3100 + idx * 17}`,
        attendedSpecialCamp: idx < 8,
        campQuota: 'regular',
        extraReason: '',
        verificationRequested: true,
        extraCertRequested: false,
        extraCertPermission: 'not_requested',
        serviceFrom: '01-07-2024',
        serviceTo: '31-03-2026',
        campFrom: '06-01-2026',
        campTo: '12-01-2026',
        verificationStatus: isVerified ? 'verified' : 'pending',
        certificateSlNo: isVerified ? String(globalCertCounter) : undefined,
        certificateIssuedAt: isVerified ? '2026-12-01T09:00:00.000Z' : undefined,
      })
    })
  }

  // Seed 2 Extra camp students in Unit 202413001 with active PO certificate permission request
  const trichyUnit = unitsPayload.find((u) => u.unitCode === '202413001')
  if (trichyUnit) {
    volunteersPayload.push(
      {
        unitCode: '202413001',
        academicYear: '2025-26',
        sNo: 51,
        name: 'Sathish Kumar R (Extra)',
        registerNumber: '202413001EX51',
        yearOfStudy: '3rd Year',
        branch: 'B.E. EEE',
        dob: '2004-08-14',
        umisNumber: 'UMIS202513001EX1',
        gender: 'Male',
        community: 'BC',
        minority: 'No',
        bloodGroup: 'O+',
        aadhaarMasked: 'XXXX-XXXX-8912',
        attendedSpecialCamp: true,
        campQuota: 'extra',
        extraReason: 'Medical & First-Aid Camp Desk Coordinator beyond 50 quota',
        verificationRequested: true,
        extraCertRequested: true,
        extraCertPermission: 'requested',
        serviceFrom: '01-07-2024',
        serviceTo: '31-03-2026',
        campFrom: '06-01-2026',
        campTo: '12-01-2026',
        verificationStatus: 'pending',
      },
      {
        unitCode: '202413001',
        academicYear: '2025-26',
        sNo: 52,
        name: 'Deepika N (Extra)',
        registerNumber: '202413001EX52',
        yearOfStudy: '3rd Year',
        branch: 'B.E. CSE',
        dob: '2004-11-21',
        umisNumber: 'UMIS202513001EX2',
        gender: 'Female',
        community: 'OBC',
        minority: 'No',
        bloodGroup: 'A+',
        aadhaarMasked: 'XXXX-XXXX-9034',
        attendedSpecialCamp: true,
        campQuota: 'extra',
        extraReason: 'Evening Digital Literacy Mentor assisting senior villagers',
        verificationRequested: true,
        extraCertRequested: true,
        extraCertPermission: 'requested',
        serviceFrom: '01-07-2024',
        serviceTo: '31-03-2026',
        campFrom: '06-01-2026',
        campTo: '12-01-2026',
        verificationStatus: 'pending',
      },
    )
  }
  await db.insertVolunteers(volunteersPayload)

  // Seed PO -> Master Verification Messages
  await db.insertMessages([
    {
      unitCode: '202411002',
      collegeName: 'College of Engineering ,Guindy, Anna University',
      region: 'Chennai',
      district: 'Chennai',
      poName: 'Dr.P.Shoba',
      poPhone: 'XXXXXX4480',
      message:
        'Submitted 7-day Special Camp details (Natham Adopted Village) and 8 sample camp volunteer details. Requesting Master verification so certificates can be issued.',
      requestType: 'unit_camp',
      regularCampCount: 8,
      extraCampCount: 0,
      campPlace: 'Natham, Thiruvallur District',
      campDates: '2026-01-06 to 2026-01-12',
      status: 'pending',
      masterReply: '',
    },
    {
      unitCode: '202413001',
      collegeName: 'University College of Engineering - BIT Campus',
      region: 'Tiruchirappalli',
      district: 'Tiruchirappalli',
      poName: 'Dr. Programme Officer (202413001)',
      poPhone: '98XXXX0001',
      message:
        'Requesting Master permission to issue certificates for 2 Extra Camp Students deployed for Medical Desk & Digital Literacy duties beyond the 50 regular quota.',
      requestType: 'extra_students',
      regularCampCount: 50,
      extraCampCount: 2,
      campPlace: 'Suriyur Adopted Village, Trichy',
      campDates: '2026-01-06 to 2026-01-12',
      status: 'pending',
      masterReply: '',
    },
  ])

  // Seed Special Camps across 5 regions
  const campUnits = [
    unitsPayload.find((u) => u.unitCode === '202411001'),
    unitsPayload.find((u) => u.unitCode === '202411002'),
    unitsPayload.find((u) => u.region === 'Coimbatore'),
    unitsPayload.find((u) => u.region === 'Tiruchirappalli'),
    unitsPayload.find((u) => u.region === 'Tirunelveli'),
    unitsPayload.find((u) => u.region === 'Madurai'),
  ].filter(Boolean) as Array<Omit<IUnit, '_id' | 'updatedAt'>>

  const campsPayload: Array<Omit<ISpecialCamp, '_id' | 'createdAt' | 'updatedAt'>> = campUnits.map(
    (u, idx) => ({
      unitCode: u.unitCode,
      collegeName: u.collegeName,
      region: u.region,
      district: u.district,
      academicYear: '2025-26',
      theme:
        idx % 2 === 0
          ? 'Youth for My Bharat & Digital Literacy'
          : 'Youth for Cleanliness, Water Conservation & Rural Health',
      adoptedVillage: u.adoptedVillage || `${u.district} Gram Panchayat`,
      panchayatUnion: `${u.district} Panchayat Union`,
      venueAddress: `Government High School Campus, ${u.adoptedVillage || u.district}`,
      contactPerson: 'Panchayat President & VAO',
      contactPhone: '98XXXX4412',
      distanceKm: 18 + idx * 4,
      conveyanceMode: 'College NSS Bus',
      fareAmount: 4500,
      startDate: '2026-01-06',
      endDate: '2026-01-12',
      durationDays: 7,
      plannedCampers: 50,
      deputedStaff: `2 Faculty Coordinators assisting ${u.poName}`,
      plannedActivities: [
        {
          title: 'Mega Blood Donation & Health Screening Camp',
          village: u.adoptedVillage || u.district,
          days: 1,
          beneficiaries: 220,
          campers: 50,
        },
        {
          title: 'Digital Literacy & My Bharat Portal Drive',
          village: u.adoptedVillage || u.district,
          days: 2,
          beneficiaries: 310,
          campers: 50,
        },
        {
          title: 'Lake Bund Desilting & 300 Native Saplings Plantation',
          village: u.adoptedVillage || u.district,
          days: 2,
          beneficiaries: 450,
          campers: 50,
        },
      ],
      proposalFileUrl: '/templates/special-camp-proposal-template.docx',
      proposalFileName: `${u.unitCode}-special-camp-proposal.docx`,
      status: idx < 4 ? 'verified' : 'pending',
      masterRemarks:
        idx < 4
          ? 'Special Camp proposal & 50 campers roster verified. Certificates unlocked.'
          : 'Under Master review — awaiting district health officer NOC.',
      verifiedAt: idx < 4 ? '2026-12-02T11:00:00.000Z' : undefined,
      verifiedBy: idx < 4 ? 'State NSS Coordinator, Anna University' : undefined,
    }),
  )
  await db.insertCamps(campsPayload)

  // Seed rich Activity / Event Reports (many Blood Donation + diverse events across all 5 regions)
  const findRegionUnit = (region: string, offset = 0) =>
    unitsPayload.filter((u) => u.region === region)[offset] || unitsPayload[0]

  const sampleActivities: Array<Omit<IActivityReport, '_id' | 'createdAt' | 'updatedAt'>> = [
    {
      unitCode: '202411001',
      collegeName: findRegionUnit('Chennai', 0).collegeName,
      region: 'Chennai',
      district: 'Chennai',
      title: 'Mega Voluntary Blood Donation Camp — CEG Red Ribbon Drive',
      category: 'Blood Donation',
      keywords: ['blood', 'blood donated', 'blood donation', 'voluntary donors', 'gh chennai'],
      eventDate: '2026-11-14',
      location: 'CEG Vivekananda Auditorium, Guindy, Chennai',
      participantsCount: 185,
      beneficiariesCount: 510,
      bloodUnitsCollected: 172,
      saplingsPlanted: 0,
      description:
        'Organized jointly by CEG NSS Units in association with Rajiv Gandhi Government General Hospital Blood Bank. 172 units of blood were voluntarily donated by students and faculty after hemoglobin screening.',
      highlights: '172 units collected · 185 NSS volunteers coordinated donor care',
      photoUrls: ['/media/camp-medical-outreach.jpg', '/media/camp-volunteers.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified with blood bank acknowledgement receipt.',
      verifiedAt: '2026-11-20T10:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: '202411002',
      collegeName: findRegionUnit('Chennai', 1).collegeName,
      region: 'Chennai',
      district: 'Chennai',
      title: 'Vidhaigal Rural Education & Youth Empowerment Camp',
      category: 'Village Outreach',
      keywords: ['vidhaigal', 'school outreach', 'digital literacy', 'rural children'],
      eventDate: '2026-10-22',
      location: 'Natham Adopted Village, Tiruvallur',
      participantsCount: 92,
      beneficiariesCount: 340,
      bloodUnitsCollected: 0,
      saplingsPlanted: 40,
      description:
        'Interactive science experiments, My Bharat digital literacy sessions, and creative arts workshops conducted for government middle school students.',
      highlights: '340 school students mentored across 4 adopted panchayat schools',
      photoUrls: ['/media/vidhaigal-creative-activity.jpg', '/media/vidhaigal-cultural-performance.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified and featured on public homepage.',
      verifiedAt: '2026-11-01T10:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Coimbatore', 2).unitCode,
      collegeName: findRegionUnit('Coimbatore', 2).collegeName,
      region: 'Coimbatore',
      district: findRegionUnit('Coimbatore', 2).district,
      title: 'Kongu Youth Blood Donation & Thalassemia Awareness Camp',
      category: 'Blood Donation',
      keywords: ['blood', 'blood donated', 'blood donation', 'coimbatore medical college'],
      eventDate: '2026-11-19',
      location: 'Main Seminar Hall, Coimbatore Campus',
      participantsCount: 240,
      beneficiariesCount: 630,
      bloodUnitsCollected: 215,
      saplingsPlanted: 0,
      description:
        '215 units of blood donated in collaboration with Coimbatore Medical College Hospital Blood Bank. Includes donor registration for rare blood groups.',
      highlights: '215 blood units donated · 240 student volunteers & donors',
      photoUrls: ['/media/camp-medical-outreach.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified by Coimbatore Regional Zone & State Master.',
      verifiedAt: '2026-11-25T15:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Tiruchirappalli', 0).unitCode,
      collegeName: findRegionUnit('Tiruchirappalli', 0).collegeName,
      region: 'Tiruchirappalli',
      district: findRegionUnit('Tiruchirappalli', 0).district,
      title: 'Cauvery Delta NSS Blood Donation & Mega Health Drive',
      category: 'Blood Donation',
      keywords: ['blood', 'blood donated', 'blood donation', 'trichy', 'health'],
      eventDate: '2026-12-03',
      location: 'BIT Campus Auditorium, Tiruchirappalli',
      participantsCount: 164,
      beneficiariesCount: 420,
      bloodUnitsCollected: 148,
      saplingsPlanted: 0,
      description:
        '148 blood units collected for KAP Viswanatham Government Medical College Hospital along with free eye & dental checkups.',
      highlights: '148 units of blood donated · 164 volunteers participated',
      photoUrls: ['/media/camp-awareness-charts.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Approved.',
      verifiedAt: '2026-12-06T09:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Madurai', 1).unitCode,
      collegeName: findRegionUnit('Madurai', 1).collegeName,
      region: 'Madurai',
      district: findRegionUnit('Madurai', 1).district,
      title: 'Madurai Region Joint NSS Blood Donation & Lifesaver Camp',
      category: 'Blood Donation',
      keywords: ['blood', 'blood donated', 'blood donation', 'madurai', 'rajaji hospital'],
      eventDate: '2026-12-08',
      location: 'Thirunagar Campus Hall, Madurai',
      participantsCount: 138,
      beneficiariesCount: 380,
      bloodUnitsCollected: 129,
      saplingsPlanted: 0,
      description:
        '129 blood units donated for Government Rajaji Hospital Madurai with emergency donor registry update.',
      highlights: '129 blood units donated · 138 student participants',
      photoUrls: ['/media/camp-volunteers.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified.',
      verifiedAt: '2026-12-10T11:30:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Tirunelveli', 0).unitCode,
      collegeName: findRegionUnit('Tirunelveli', 0).collegeName,
      region: 'Tirunelveli',
      district: findRegionUnit('Tirunelveli', 0).district,
      title: 'Southern Tamil Nadu Blood Donation & Coastal Green Drive',
      category: 'Blood Donation',
      keywords: ['blood', 'blood donated', 'blood donation', 'tirunelveli', 'plantation'],
      eventDate: '2026-12-12',
      location: 'Perumalpuram Campus, Tirunelveli',
      participantsCount: 120,
      beneficiariesCount: 300,
      bloodUnitsCollected: 112,
      saplingsPlanted: 150,
      description:
        'Combined voluntary blood donation drive (112 units donated to Tirunelveli MCH) and 150 native saplings planted around campus rainwater harvesting bunds.',
      highlights: '112 blood units donated + 150 native saplings planted',
      photoUrls: ['/media/camp-tree-planting.jpg'],
      status: 'pending',
      isFeaturedPublic: false,
      masterRemarks: '',
    },
    {
      unitCode: findRegionUnit('Coimbatore', 6).unitCode,
      collegeName: findRegionUnit('Coimbatore', 6).collegeName,
      region: 'Coimbatore',
      district: findRegionUnit('Coimbatore', 6).district,
      title: 'Green Tamil Nadu — 1,000 Miyawaki Saplings Plantation',
      category: 'Tree Plantation',
      keywords: ['tree', 'saplings', 'green campus', 'environment', 'miyawaki'],
      eventDate: '2026-11-05',
      location: 'Peelamedu Adopted Village Tank Bund',
      participantsCount: 145,
      beneficiariesCount: 800,
      bloodUnitsCollected: 0,
      saplingsPlanted: 1000,
      description:
        'Planted 1,000 native Pongamia, Neem, and Tamarind saplings with drip-water bottles and geo-tagged student guardianship.',
      highlights: '1,000 native trees planted with 94% survival audit',
      photoUrls: ['/media/camp-tree-planting.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified.',
      verifiedAt: '2026-11-12T10:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Chennai', 14).unitCode,
      collegeName: findRegionUnit('Chennai', 14).collegeName,
      region: 'Chennai',
      district: findRegionUnit('Chennai', 14).district,
      title: 'Swachhata Hi Seva — Village Pond & Plastic-Free Drive',
      category: 'Cleanliness Drive',
      keywords: ['swachhata', 'cleanliness', 'plastic free', 'pond cleanup'],
      eventDate: '2026-10-02',
      location: 'Chromepet & Tambaram Adopted Wards',
      participantsCount: 110,
      beneficiariesCount: 620,
      bloodUnitsCollected: 0,
      saplingsPlanted: 60,
      description:
        'Cleaned 2.5 km of community walkways, segregated 420 kg of recyclable waste, and distributed cloth bags to local households.',
      highlights: '420 kg plastic waste cleared · 110 volunteers active',
      photoUrls: ['/media/camp-village-cleanup.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Verified.',
      verifiedAt: '2026-10-09T14:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: findRegionUnit('Madurai', 7).unitCode,
      collegeName: findRegionUnit('Madurai', 7).collegeName,
      region: 'Madurai',
      district: findRegionUnit('Madurai', 7).district,
      title: 'Youth for Digital Literacy & Cyber Safety Rural Workshop',
      category: 'Digital Literacy',
      keywords: ['digital literacy', 'my bharat', 'upi safety', 'cyber awareness'],
      eventDate: '2026-11-28',
      location: 'Pasumalai Panchayat Library & School',
      participantsCount: 84,
      beneficiariesCount: 410,
      bloodUnitsCollected: 0,
      saplingsPlanted: 0,
      description:
        'Trained rural elders, self-help group women, and youth on UPI fraud prevention, DigiLocker, and My Bharat Portal registration.',
      highlights: '410 villagers trained · 84 NSS tech volunteers',
      photoUrls: ['/media/camp-awareness-charts.jpg'],
      status: 'verified',
      isFeaturedPublic: true,
      masterRemarks: 'Aligned with 2025-26 Regional Directorate theme.',
      verifiedAt: '2026-12-03T12:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
  ]
  await db.insertActivities(sampleActivities)

  // Seed Sample Document Submissions (UC Reports, Stamped Receipts, Enrollment Sheets)
  const docsPayload: Array<Omit<IDocumentSubmission, '_id' | 'createdAt' | 'updatedAt'>> = [
    {
      unitCode: '202411001',
      collegeName: findRegionUnit('Chennai', 0).collegeName,
      region: 'Chennai',
      district: 'Chennai',
      docType: 'uc_regular',
      academicYear: '2025-26',
      title: 'Audited Statement of Accounts & UC — Regular Activities (Apr–Mar)',
      fileUrl: '/templates/nss-uc-report-template.pdf',
      fileName: 'CEG-Unit1-UC-Regular-2025-26.pdf',
      mimeType: 'application/pdf',
      amountRs: 35500,
      notes: '1st & 2nd PFMS installments utilized and CA audited.',
      status: 'verified',
      masterRemarks: 'Audit seal & Principal signature verified.',
      verifiedAt: '2026-11-30T10:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
    {
      unitCode: '202411002',
      collegeName: findRegionUnit('Chennai', 1).collegeName,
      region: 'Chennai',
      district: 'Chennai',
      docType: 'stamped_receipt',
      academicYear: '2025-26',
      title: 'PFMS Grant Stamped Receipt (1st Installment)',
      fileUrl: '/templates/stamped-receipt-template.docx',
      fileName: 'CEG-Unit2-Stamped-Receipt.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      amountRs: 17750,
      notes: 'Signed by Programme Officer and Dean CEG with revenue stamp.',
      status: 'pending',
      masterRemarks: '',
    },
    {
      unitCode: findRegionUnit('Coimbatore', 2).unitCode,
      collegeName: findRegionUnit('Coimbatore', 2).collegeName,
      region: 'Coimbatore',
      district: findRegionUnit('Coimbatore', 2).district,
      docType: 'volunteer_list',
      academicYear: '2025-26',
      title: '100-Volunteer Enrolment Roster (2025–26)',
      fileUrl: '/templates/volunteers-name-list-template.xlsx',
      fileName: 'Coimbatore-Volunteers-100.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      notes: 'Includes UMIS IDs, community breakdown, and blood groups.',
      status: 'verified',
      masterRemarks: '100 volunteers validated.',
      verifiedAt: '2026-12-01T14:00:00.000Z',
      verifiedBy: 'Master Coordinator',
    },
  ]
  await db.insertDocuments(docsPayload)

  // Seed Public News & Circulars (Editable without code by Master!)
  const newsPayload: Array<Omit<INewsItem, '_id' | 'createdAt' | 'updatedAt'>> = [
    {
      title: 'Special Camp Proposals 2025–26 Open for All 400 NSS Units',
      tamilTitle: 'சிறப்பு முகாம் திட்ட அறிக்கை 2025–26 சமர்ப்பிப்பு தொடக்கம்',
      category: 'Circular',
      summary:
        'All 292 affiliated colleges across 5 Anna University regions must upload Special Camp proposals 30 days ahead of camp dates for Master verification and e-Certificate activation.',
      body:
        'Programme Officers are requested to download the official Special Camp Proposal proforma from the Downloads center, complete the online camp submission along with the 50-camper volunteer list, and submit for Master Coordinator verification.',
      publishedDate: '2026-12-18',
      pinned: true,
      isPublished: true,
      attachmentUrl: '/templates/special-camp-proposal-template.docx',
      cardColor: 'terracotta',
    },
    {
      title: 'State-Wide Mega Blood Donation Drive Crosses 4,800+ Units',
      tamilTitle: 'தமிழ்நாடு முழுவதும் மாபெரும் இரத்ததான முகாம் சாதனை',
      category: 'Event Update',
      summary:
        'NSS units across Chennai, Coimbatore, Tiruchirappalli, Tirunelveli, and Madurai partnered with Government Medical College blood banks to serve thousands of patients.',
      body:
        'Consolidated blood donation reports can now be generated instantaneously from the Master Coordinator Analytics Console with college-wise donor and volunteer totals.',
      publishedDate: '2026-12-14',
      pinned: false,
      isPublished: true,
      cardColor: 'white',
    },
    {
      title: 'Annual Theme 2025–26: Youth for My Bharat & Digital Literacy',
      tamilTitle: '2025–26 கருப்பொருள்: என் பாரதம் மற்றும் டிஜிட்டல் கல்வியறிவு',
      category: 'Announcement',
      summary:
        'As directed by the NSS Regional Directorate, Chennai, all Regular and Special Camp activities must highlight My Bharat registration and rural digital empowerment.',
      body:
        'Download the official Regional Directorate circular from the Forms & Circulars library and incorporate digital literacy workshops in adopted villages.',
      publishedDate: '2026-12-05',
      pinned: false,
      isPublished: true,
      attachmentUrl: '/templates/nss-annual-themes-circular.pdf',
      cardColor: 'forest',
    },
  ]
  await db.insertNews(newsPayload)

  // Seed No-Code Public Page CMS Configuration
  const siteConfigPayload: Omit<ISiteConfig, '_id' | 'updatedAt'> = {
    heroTitle: 'Tamil Nadu NSS Portal',
    heroTamilTitle: 'தேசிய நலப்பணித் திட்டம் · அண்ணா பல்கலைக்கழகம்',
    heroSubtitle: 'Anna University NSS Cell · 400 Units Across 292+ Colleges',
    heroTagline: 'Not Me, But You · சேவா பரமோ தர்மஃ',
    announcementPill: 'Special Camp & UC Verification Open · 2025–26 Cycle',
    announcementLink: '/downloads',
    countdownTitle: 'STATE NSS ANNUAL CAMP & AWARDS SUMMIT IN',
    countdownTargetDate: '2027-02-20T09:30:00',
    showcaseTitle: 'One Spirit.',
    showcaseSubtitle: '400 Units · 292+ Colleges · 40,000+ Volunteers across 5 Regions.',
    showcaseDescription:
      'From Chennai coastal cleanups and Guindy blood donation drives to Nilgiris tree plantations and Madurai rural digital literacy camps — Anna University NSS unites engineering youth in service of Tamil Nadu.',
    missionHeading: 'Where Tamil Nadu youth serve together',
    missionTamilSubtext: 'எனக்கல்ல உனக்கே — சமுதாய நலனில் மாணவர் சக்தி',
    missionParagraph:
      'The National Service Scheme Cell at Anna University, Chennai coordinates 400 vibrant units across Chennai, Coimbatore, Tiruchirappalli, Tirunelveli, and Madurai regions — bridging campus innovation with adopted village transformation.',
    annualThemeTitle: 'Youth for My Bharat & Digital Literacy',
    annualThemes: [
      'Youth for My Bharat (என் பாரதத்துக்கான இளைஞர்கள்)',
      'Youth for Digital Literacy (டிஜிட்டல் கல்வியறிவுக்கான இளைஞர்கள்)',
      'Voluntary Blood Donation & Community Health Outreach',
      'Green Tamil Nadu — Water Conservation & Sapling Drives',
    ],
    highlightCards: [
      {
        title: '400 Active Units',
        badge: '5 Regional Zones',
        description:
          'Direct digital workspace for all 400 Programme Officers across 292+ engineering & university colleges in Tamil Nadu.',
        accentColor: '#a8441a',
      },
      {
        title: '7-Day Special Camps',
        badge: 'Adopted Villages',
        description:
          'Online camp proposal submission, Master verification, PFMS UC tracking, and auto-numbered NSS e-Certificates.',
        accentColor: '#1e3a2b',
      },
      {
        title: 'Live Impact Analytics',
        badge: 'Instant PDF Reports',
        description:
          'Search any theme like Blood Donation or Tree Plantation to compile verified state-wide college and participant reports.',
        accentColor: '#e8933a',
      },
    ],
    coordinators: [
      {
        name: 'State NSS Programme Coordinator',
        role: 'Master Coordinator — Anna University NSS Cell',
        region: 'Tamil Nadu (Headquarters: Guindy, Chennai)',
        institution: 'Anna University, Chennai – 600 025',
        email: 'coordinator@nss-annauniv.edu.in',
        phone: '044-2235-7000',
      },
      {
        name: 'Dr. C. Samuel Chelliah',
        role: 'Regional Director — NSS Regional Directorate',
        region: 'Tamil Nadu, Puducherry & A&N Islands',
        institution: 'Shastri Bhawan, Nungambakkam, Chennai – 600 006',
        email: 'nssrdchennai@gmail.com',
        phone: '044-2981-9704',
      },
      {
        name: 'Chennai Zonal NSS Liaison Office',
        role: '117 Units · 85 Colleges',
        region: 'Chennai, Chengalpattu, Kanchipuram, Tiruvallur, Vellore',
        institution: 'College of Engineering Guindy, Anna University',
        email: 'chennai.zone@nss-annauniv.edu.in',
        phone: '044-2235-8491',
      },
      {
        name: 'Coimbatore, Trichy, Tirunelveli & Madurai Regional Desks',
        role: '283 Units · 207 Colleges',
        region: 'Western, Delta & Southern Tamil Nadu',
        institution: 'Anna University Regional Campuses',
        email: 'regions@nss-annauniv.edu.in',
        phone: '0422-2984-000',
      },
    ],
    downloadForms: [
      {
        id: 'form-volunteers',
        title: 'NSS Volunteers Enrolment Name List (100 Count)',
        category: 'Volunteer Roster',
        description:
          'Official Excel template (UMIS No., Gender, OC/SC/ST/OBC, Blood Group, Aadhaar) for importing up to 100 unit volunteers.',
        fileUrl: '/templates/volunteers-name-list-template.xlsx',
        enabled: true,
      },
      {
        id: 'form-special-camp',
        title: 'Special Camp Proposal Proforma (2025–26)',
        category: 'Special Camp',
        description:
          'Official DOCX proforma for 7-day adopted village special camps (50 campers/unit, budget, daily schedule).',
        fileUrl: '/templates/special-camp-proposal-template.docx',
        enabled: true,
      },
      {
        id: 'form-enrollment',
        title: 'NSS Unit Enrollment Data Sheet (2025–26)',
        category: 'Unit Profile',
        description:
          'Annual FU/SFU enrollment summary, PO details, special camp summary, and SBI ZBSA / PFMS bank details sheet.',
        fileUrl: '/templates/unit-enrollment-data-sheet-template.docx',
        enabled: true,
      },
      {
        id: 'form-uc',
        title: 'NSS Utilisation Certificate & Statement of Accounts',
        category: 'Finance & Audit',
        description:
          'Official PDF templates for Regular Activities (Apr–Mar) and Special Camp Receipts & Payments with CA Audit Certificate.',
        fileUrl: '/templates/nss-uc-report-template.pdf',
        enabled: true,
      },
      {
        id: 'form-receipt',
        title: 'PFMS Grant Stamped Receipt Form',
        category: 'Finance & Audit',
        description:
          'Stamped acknowledgement receipt for 1st / 2nd PFMS installment released from Anna University NSS Cell.',
        fileUrl: '/templates/stamped-receipt-template.docx',
        enabled: true,
      },
      {
        id: 'form-themes',
        title: 'NSS Annual Activities Theme Circular',
        category: 'Circular',
        description:
          'Official circular from NSS Regional Directorate Chennai specifying annual NSS focus themes.',
        fileUrl: '/templates/nss-annual-themes-circular.pdf',
        enabled: true,
      },
    ],
    galleryItems: [
      {
        id: 'gal-1',
        title: 'Blood Donation & Rural Health Screening',
        category: 'Blood Donation',
        region: 'Chennai',
        dateLabel: 'Nov 2026',
        imageUrl: '/media/camp-medical-outreach.jpg',
        featured: true,
      },
      {
        id: 'gal-2',
        title: 'Miyawaki Saplings Plantation Drive',
        category: 'Tree Plantation',
        region: 'Coimbatore',
        dateLabel: 'Nov 2026',
        imageUrl: '/media/camp-tree-planting.jpg',
        featured: true,
      },
      {
        id: 'gal-3',
        title: 'Adopted Village Swachhata Cleanup',
        category: 'Cleanliness Drive',
        region: 'Tiruchirappalli',
        dateLabel: 'Oct 2026',
        imageUrl: '/media/camp-village-cleanup.jpg',
        featured: true,
      },
      {
        id: 'gal-4',
        title: 'Vidhaigal Youth Cultural & Literacy Fest',
        category: 'Village Outreach',
        region: 'Chennai',
        dateLabel: 'Oct 2026',
        imageUrl: '/media/vidhaigal-cultural-performance.jpg',
        featured: true,
      },
      {
        id: 'gal-5',
        title: 'Digital Literacy & My Bharat Charts',
        category: 'Digital Literacy',
        region: 'Madurai',
        dateLabel: 'Nov 2026',
        imageUrl: '/media/camp-awareness-charts.jpg',
        featured: false,
      },
      {
        id: 'gal-6',
        title: 'State Special Camp Volunteers Squad',
        category: 'Special Camp',
        region: 'Tirunelveli',
        dateLabel: 'Dec 2026',
        imageUrl: '/media/camp-volunteers.jpg',
        featured: false,
      },
    ],
    footerContact: {
      email: 'nss@annauniv.edu',
      phone: '+91 44 2235 7000',
      address: 'NSS Cell, Anna University, Sardar Patel Road, Guindy, Chennai – 600 025, Tamil Nadu',
      instagram: '@annauniv_nss_tn',
      mapUrl: 'https://maps.google.com/?q=Anna+University+Guindy+Chennai',
    },
    certificateSignatures: {
      headLabel: 'Head of Institution',
      coordinatorName: 'Dr. Programme Coordinator NSS',
      regionalDirectorName: 'Dr. Regional Director NSS',
      viceChancellorName: 'Vice Chancellor, Anna University',
    },
    themeSettings: {
      primaryAccent: '#a8441a',
      showCountdown: true,
      showSongPlayer: true,
      showTamilHeadings: true,
    },
  }
  await db.upsertSiteConfig(siteConfigPayload)

  return { units: unitsPayload.length, users: usersPayload.length }
}

// Allow CLI execution: npm run seed
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isMain) {
  initDatabase()
    .then(async (mode) => {
      const res = await runSeed(true)
      console.log(`[SEED] Completed in ${mode} mode: ${res.units} units, ${res.users} users seeded.`)
      process.exit(0)
    })
    .catch((err) => {
      console.error('[SEED] Failed:', err)
      process.exit(1)
    })
}
