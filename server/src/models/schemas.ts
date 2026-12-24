import mongoose, { Schema } from 'mongoose'

export type UserRole = 'master' | 'unit'
export type VerificationStatus = 'pending' | 'verified' | 'changes_requested'

export interface IUser {
  _id: string
  email: string
  passwordHash: string
  role: UserRole
  unitCode?: string
  name: string
  designation: string
  createdAt: string
}

export interface IEnrollmentSummary {
  maleOC: number
  femaleOC: number
  maleSC: number
  femaleSC: number
  maleST: number
  femaleST: number
}

export interface IUnit {
  _id: string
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
  enrollmentSummary: IEnrollmentSummary
  grantReceived: number
  verificationStatus: VerificationStatus
  masterRemarks: string
  verifiedAt?: string
  verifiedBy?: string
  updatedAt: string
}

export interface IVolunteer {
  _id: string
  unitCode: string
  academicYear: string
  sNo: number
  name: string
  registerNumber: string
  yearOfStudy: string
  branch: string
  dob: string
  umisNumber: string
  gender: 'Male' | 'Female' | 'Other'
  community: 'OC' | 'OBC' | 'BC' | 'MBC' | 'SC' | 'ST'
  minority: 'Yes' | 'No'
  bloodGroup: string
  aadhaarMasked: string
  attendedSpecialCamp: boolean
  campQuota: 'regular' | 'extra'
  extraReason?: string
  verificationRequested?: boolean
  extraCertRequested?: boolean
  extraCertPermission?: 'not_requested' | 'requested' | 'approved' | 'rejected'
  extraPermissionGrantedAt?: string
  extraPermissionGrantedBy?: string
  extraMasterRemarks?: string
  serviceFrom: string
  serviceTo: string
  campFrom: string
  campTo: string
  verificationStatus: VerificationStatus
  certificateSlNo?: string
  certificateIssuedAt?: string
  createdAt: string
}

export interface IVerificationMessage {
  _id: string
  unitCode: string
  collegeName: string
  region: string
  district: string
  poName: string
  poPhone: string
  message: string
  requestType?: 'unit_camp' | 'extra_students'
  regularCampCount: number
  extraCampCount: number
  campPlace?: string
  campDates?: string
  status: VerificationStatus
  masterReply: string
  createdAt: string
  resolvedAt?: string
}

export interface ICampActivityPlan {
  title: string
  village: string
  days: number
  beneficiaries: number
  campers: number
}

export interface ISpecialCamp {
  _id: string
  unitCode: string
  collegeName: string
  region: string
  district: string
  academicYear: string
  theme: string
  adoptedVillage: string
  panchayatUnion: string
  venueAddress: string
  contactPerson: string
  contactPhone: string
  distanceKm: number
  conveyanceMode: string
  fareAmount: number
  startDate: string
  endDate: string
  durationDays: number
  plannedCampers: number
  deputedStaff: string
  plannedActivities: ICampActivityPlan[]
  proposalFileUrl?: string
  proposalFileName?: string
  completionReportFileUrl?: string
  completionReportFileName?: string
  status: VerificationStatus
  masterRemarks: string
  verifiedAt?: string
  verifiedBy?: string
  createdAt: string
  updatedAt: string
}

export interface IActivityReport {
  _id: string
  unitCode: string
  collegeName: string
  region: string
  district: string
  title: string
  category: string
  keywords: string[]
  eventDate: string
  location: string
  participantsCount: number
  beneficiariesCount: number
  bloodUnitsCollected: number
  saplingsPlanted: number
  description: string
  highlights: string
  photoUrls: string[]
  filledFormUrl?: string
  filledFormName?: string
  status: VerificationStatus
  isFeaturedPublic: boolean
  masterRemarks: string
  verifiedAt?: string
  verifiedBy?: string
  createdAt: string
  updatedAt: string
}

export type DocumentType =
  | 'enrollment_sheet'
  | 'uc_regular'
  | 'uc_special_camp'
  | 'stamped_receipt'
  | 'volunteer_list'
  | 'event_report'
  | 'other'

export interface IDocumentSubmission {
  _id: string
  unitCode: string
  collegeName: string
  region: string
  district: string
  docType: DocumentType
  academicYear: string
  title: string
  fileUrl: string
  fileName: string
  mimeType: string
  amountRs?: number
  notes: string
  status: VerificationStatus
  masterRemarks: string
  verifiedAt?: string
  verifiedBy?: string
  createdAt: string
  updatedAt: string
}

export interface INewsItem {
  _id: string
  title: string
  tamilTitle?: string
  category: 'Announcement' | 'Circular' | 'Camp Update' | 'Event Update' | 'Press Release'
  summary: string
  body: string
  publishedDate: string
  pinned: boolean
  isPublished: boolean
  attachmentUrl?: string
  cardColor: 'terracotta' | 'white' | 'forest'
  createdAt: string
  updatedAt: string
}

export interface ISiteConfig {
  _id: string
  heroTitle: string
  heroTamilTitle: string
  heroSubtitle: string
  heroTagline: string
  announcementPill: string
  announcementLink: string
  countdownTitle: string
  countdownTargetDate: string
  showcaseTitle: string
  showcaseSubtitle: string
  showcaseDescription: string
  missionHeading: string
  missionTamilSubtext: string
  missionParagraph: string
  annualThemeTitle: string
  annualThemes: string[]
  highlightCards: Array<{
    title: string
    badge: string
    description: string
    accentColor: string
  }>
  coordinators: Array<{
    name: string
    role: string
    region: string
    institution: string
    email: string
    phone: string
  }>
  downloadForms: Array<{
    id: string
    title: string
    category: string
    description: string
    fileUrl: string
    enabled: boolean
  }>
  galleryItems: Array<{
    id: string
    title: string
    category: string
    region: string
    dateLabel: string
    imageUrl: string
    featured: boolean
  }>
  footerContact: {
    email: string
    phone: string
    address: string
    instagram: string
    mapUrl: string
  }
  certificateSignatures: {
    headLabel: string
    coordinatorName: string
    regionalDirectorName: string
    viceChancellorName: string
    coordinatorSignatureUrl?: string
    regionalDirectorSignatureUrl?: string
  }
  themeSettings: {
    primaryAccent: string
    showCountdown: boolean
    showSongPlayer: boolean
    showTamilHeadings: boolean
  }
  updatedAt: string
}

const UserSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['master', 'unit'], required: true },
    unitCode: { type: String, index: true },
    name: { type: String, required: true },
    designation: { type: String, default: '' },
  },
  { timestamps: true },
)

const UnitSchema = new Schema<IUnit>(
  {
    unitCode: { type: String, required: true, unique: true, index: true },
    unitNumber: { type: Number, required: true },
    totalUnitsInCollege: { type: Number, default: 1 },
    collegeName: { type: String, required: true, index: true },
    displayUnitName: { type: String, required: true },
    tneaCode: { type: String, default: '' },
    region: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    address: { type: String, default: '' },
    pfmsCode: { type: String, default: '' },
    zbsaAccount: { type: String, default: '' },
    ifscCode: { type: String, default: '' },
    bankBranch: { type: String, default: '' },
    poName: { type: String, default: '' },
    poEmail: { type: String, default: '' },
    poPhone: { type: String, default: '' },
    poTrained: { type: String, default: 'Trained' },
    principalName: { type: String, default: '' },
    unitType: { type: String, enum: ['FU', 'SFU'], default: 'FU' },
    adoptedVillage: { type: String, default: '' },
    enrolledTotal: { type: Number, default: 100 },
    campStrength: { type: Number, default: 50 },
    enrollmentSummary: {
      maleOC: { type: Number, default: 0 },
      femaleOC: { type: Number, default: 0 },
      maleSC: { type: Number, default: 0 },
      femaleSC: { type: Number, default: 0 },
      maleST: { type: Number, default: 0 },
      femaleST: { type: Number, default: 0 },
    },
    grantReceived: { type: Number, default: 0 },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    masterRemarks: { type: String, default: '' },
    verifiedAt: String,
    verifiedBy: String,
  },
  { timestamps: true },
)

const VolunteerSchema = new Schema<IVolunteer>(
  {
    unitCode: { type: String, required: true, index: true },
    academicYear: { type: String, default: '2025-26' },
    sNo: { type: Number, default: 1 },
    name: { type: String, required: true },
    registerNumber: { type: String, required: true },
    yearOfStudy: { type: String, default: '2nd Year' },
    branch: { type: String, default: '' },
    dob: { type: String, default: '' },
    umisNumber: { type: String, default: '' },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], default: 'Male' },
    community: { type: String, enum: ['OC', 'OBC', 'BC', 'MBC', 'SC', 'ST'], default: 'OC' },
    minority: { type: String, enum: ['Yes', 'No'], default: 'No' },
    bloodGroup: { type: String, default: 'O+' },
    aadhaarMasked: { type: String, default: 'XXXX-XXXX-0000' },
    attendedSpecialCamp: { type: Boolean, default: true },
    campQuota: { type: String, enum: ['regular', 'extra'], default: 'regular' },
    extraReason: { type: String, default: '' },
    verificationRequested: { type: Boolean, default: false },
    extraCertRequested: { type: Boolean, default: false },
    extraCertPermission: {
      type: String,
      enum: ['not_requested', 'requested', 'approved', 'rejected'],
      default: 'not_requested',
    },
    extraPermissionGrantedAt: String,
    extraPermissionGrantedBy: String,
    extraMasterRemarks: { type: String, default: '' },
    serviceFrom: { type: String, default: '01-07-2024' },
    serviceTo: { type: String, default: '31-03-2026' },
    campFrom: { type: String, default: '06-01-2025' },
    campTo: { type: String, default: '12-01-2025' },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    certificateSlNo: String,
    certificateIssuedAt: String,
  },
  { timestamps: true },
)

const SpecialCampSchema = new Schema<ISpecialCamp>(
  {
    unitCode: { type: String, required: true, index: true },
    collegeName: { type: String, required: true },
    region: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    academicYear: { type: String, default: '2025-26' },
    theme: { type: String, required: true },
    adoptedVillage: { type: String, required: true },
    panchayatUnion: { type: String, default: '' },
    venueAddress: { type: String, default: '' },
    contactPerson: { type: String, default: '' },
    contactPhone: { type: String, default: '' },
    distanceKm: { type: Number, default: 15 },
    conveyanceMode: { type: String, default: 'College Bus' },
    fareAmount: { type: Number, default: 0 },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    durationDays: { type: Number, default: 7 },
    plannedCampers: { type: Number, default: 50 },
    deputedStaff: { type: String, default: '' },
    plannedActivities: { type: Schema.Types.Mixed, default: [] },
    proposalFileUrl: String,
    proposalFileName: String,
    completionReportFileUrl: String,
    completionReportFileName: String,
    status: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    masterRemarks: { type: String, default: '' },
    verifiedAt: String,
    verifiedBy: String,
  },
  { timestamps: true },
)

const ActivityReportSchema = new Schema<IActivityReport>(
  {
    unitCode: { type: String, required: true, index: true },
    collegeName: { type: String, required: true, index: true },
    region: { type: String, required: true, index: true },
    district: { type: String, required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, required: true, index: true },
    keywords: { type: [String], default: [] },
    eventDate: { type: String, required: true },
    location: { type: String, default: '' },
    participantsCount: { type: Number, default: 0 },
    beneficiariesCount: { type: Number, default: 0 },
    bloodUnitsCollected: { type: Number, default: 0 },
    saplingsPlanted: { type: Number, default: 0 },
    description: { type: String, default: '' },
    highlights: { type: String, default: '' },
    photoUrls: { type: [String], default: [] },
    filledFormUrl: String,
    filledFormName: String,
    status: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    isFeaturedPublic: { type: Boolean, default: false },
    masterRemarks: { type: String, default: '' },
    verifiedAt: String,
    verifiedBy: String,
  },
  { timestamps: true },
)

const DocumentSubmissionSchema = new Schema<IDocumentSubmission>(
  {
    unitCode: { type: String, required: true, index: true },
    collegeName: { type: String, required: true },
    region: { type: String, required: true },
    district: { type: String, required: true },
    docType: { type: String, required: true },
    academicYear: { type: String, default: '2025-26' },
    title: { type: String, required: true },
    fileUrl: { type: String, required: true },
    fileName: { type: String, required: true },
    mimeType: { type: String, default: 'application/pdf' },
    amountRs: Number,
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    masterRemarks: { type: String, default: '' },
    verifiedAt: String,
    verifiedBy: String,
  },
  { timestamps: true },
)

const NewsItemSchema = new Schema<INewsItem>(
  {
    title: { type: String, required: true },
    tamilTitle: String,
    category: { type: String, default: 'Announcement' },
    summary: { type: String, required: true },
    body: { type: String, default: '' },
    publishedDate: { type: String, required: true },
    pinned: { type: Boolean, default: false },
    isPublished: { type: Boolean, default: true },
    attachmentUrl: String,
    cardColor: { type: String, enum: ['terracotta', 'white', 'forest'], default: 'white' },
  },
  { timestamps: true },
)

const SiteConfigSchema = new Schema<ISiteConfig>(
  {
    heroTitle: String,
    heroTamilTitle: String,
    heroSubtitle: String,
    heroTagline: String,
    announcementPill: String,
    announcementLink: String,
    countdownTitle: String,
    countdownTargetDate: String,
    showcaseTitle: String,
    showcaseSubtitle: String,
    showcaseDescription: String,
    missionHeading: String,
    missionTamilSubtext: String,
    missionParagraph: String,
    annualThemeTitle: String,
    annualThemes: [String],
    highlightCards: { type: Schema.Types.Mixed, default: [] },
    coordinators: { type: Schema.Types.Mixed, default: [] },
    downloadForms: { type: Schema.Types.Mixed, default: [] },
    galleryItems: { type: Schema.Types.Mixed, default: [] },
    footerContact: { type: Schema.Types.Mixed, default: {} },
    certificateSignatures: { type: Schema.Types.Mixed, default: {} },
    themeSettings: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true },
)

const VerificationMessageSchema = new Schema<IVerificationMessage>(
  {
    unitCode: { type: String, required: true, index: true },
    collegeName: { type: String, required: true },
    region: { type: String, required: true },
    district: { type: String, required: true },
    poName: { type: String, required: true },
    poPhone: { type: String, default: '' },
    message: { type: String, required: true },
    requestType: {
      type: String,
      enum: ['unit_camp', 'extra_students'],
      default: 'unit_camp',
    },
    regularCampCount: { type: Number, default: 0 },
    extraCampCount: { type: Number, default: 0 },
    campPlace: String,
    campDates: String,
    status: {
      type: String,
      enum: ['pending', 'verified', 'changes_requested'],
      default: 'pending',
    },
    masterReply: { type: String, default: '' },
    resolvedAt: String,
  },
  { timestamps: true },
)

export const VerificationMessageModel =
  mongoose.models.VerificationMessage ||
  mongoose.model<IVerificationMessage>('VerificationMessage', VerificationMessageSchema)

export const UserModel = mongoose.models.User || mongoose.model<IUser>('User', UserSchema)
export const UnitModel = mongoose.models.Unit || mongoose.model<IUnit>('Unit', UnitSchema)
export const VolunteerModel = mongoose.models.Volunteer || mongoose.model<IVolunteer>('Volunteer', VolunteerSchema)
export const SpecialCampModel = mongoose.models.SpecialCamp || mongoose.model<ISpecialCamp>('SpecialCamp', SpecialCampSchema)
export const ActivityReportModel = mongoose.models.ActivityReport || mongoose.model<IActivityReport>('ActivityReport', ActivityReportSchema)
export const DocumentSubmissionModel = mongoose.models.DocumentSubmission || mongoose.model<IDocumentSubmission>('DocumentSubmission', DocumentSubmissionSchema)
export const NewsItemModel = mongoose.models.NewsItem || mongoose.model<INewsItem>('NewsItem', NewsItemSchema)
export const SiteConfigModel = mongoose.models.SiteConfig || mongoose.model<ISiteConfig>('SiteConfig', SiteConfigSchema)
