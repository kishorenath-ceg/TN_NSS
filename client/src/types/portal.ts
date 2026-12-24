export type UserRole = 'master' | 'unit'
export type VerificationStatus = 'pending' | 'verified' | 'changes_requested'

export interface AuthUser {
  id: string
  email: string
  role: UserRole
  unitCode?: string
  name: string
  designation: string
}

export interface EnrollmentSummary {
  maleOC: number
  femaleOC: number
  maleSC: number
  femaleSC: number
  maleST: number
  femaleST: number
}

export interface NssUnit {
  _id?: string
  unitCode: string
  unitNumber: number
  totalUnitsInCollege: number
  collegeName: string
  displayUnitName: string
  tneaCode: string
  region: string
  district: string
  address?: string
  pfmsCode?: string
  zbsaAccount?: string
  ifscCode?: string
  bankBranch?: string
  poName: string
  poEmail?: string
  poPhone?: string
  poTrained: string
  principalName?: string
  unitType?: 'FU' | 'SFU'
  adoptedVillage: string
  enrolledTotal: number
  campStrength?: number
  enrollmentSummary?: EnrollmentSummary
  grantReceived?: number
  verificationStatus: VerificationStatus
  masterRemarks?: string
  verifiedAt?: string
  verifiedBy?: string
  // Master-enriched summary fields
  volunteersCount?: number
  regularCampCount?: number
  extraCampCount?: number
  campPlace?: string
  campDates?: string
  pendingMessagesCount?: number
}

export interface Volunteer {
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
  campQuota?: 'regular' | 'extra'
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
}

export interface VerificationMessage {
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

export interface CampusBranch {
  slug: string
  shortName: string
  fullName: string
  tamilName: string
  location: string
  tagline: string
  accent: string
  externalProjectUrl?: string
  units: NssUnit[]
}

export interface SpecialCamp {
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
  plannedActivities: Array<{
    title: string
    village: string
    days: number
    beneficiaries: number
    campers: number
  }>
  proposalFileUrl?: string
  proposalFileName?: string
  completionReportFileUrl?: string
  completionReportFileName?: string
  status: VerificationStatus
  masterRemarks: string
}

export interface ActivityReport {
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
}

export interface DocumentSubmission {
  _id: string
  unitCode: string
  collegeName: string
  region: string
  district: string
  docType: string
  academicYear: string
  title: string
  fileUrl: string
  fileName: string
  mimeType: string
  amountRs?: number
  notes: string
  status: VerificationStatus
  masterRemarks: string
  createdAt: string
}

export interface NewsItem {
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
}

export interface SiteConfig {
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
}

export interface PublicStats {
  totalUnits: number
  totalColleges: number
  totalDistricts: number
  totalVolunteers: number
  verifiedActivitiesCount: number
  verifiedCampsCount: number
  totalBloodUnits: number
  totalSaplings: number
  regions: Array<{
    region: string
    units: number
    colleges: number
    verifiedUnits: number
    districts: string[]
  }>
}
