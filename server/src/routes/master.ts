import { Router } from 'express'
import XLSX from 'xlsx'
import { db } from '../db/repository.js'
import { type AuthedRequest, paramStr, requireAuth, requireMaster } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import type { IUnit, IVolunteer, VerificationStatus } from '../models/schemas.js'
import {
  buildCampAttendanceListPdf,
  buildConsolidatedActivityReportPdf,
  type CampAttendancePdfRow,
} from '../services/pdfService.js'

export const masterRouter = Router()

masterRouter.use(requireAuth, requireMaster)

// GET /api/master/overview - Executive dashboard analytics
masterRouter.get('/overview', async (_req, res) => {
  const [{ items: units }, camps, activities, documents, volunteers, messages] = await Promise.all([
    db.findUnits({}),
    db.listCamps({}),
    db.listActivities({}),
    db.listDocuments({}),
    db.listVolunteers({}),
    db.listMessages({}),
  ])

  const bloodEvents = activities.filter(
    (a) =>
      a.category.toLowerCase().includes('blood') ||
      a.bloodUnitsCollected > 0 ||
      a.title.toLowerCase().includes('blood'),
  )

  const pendingExtraVolunteers = volunteers.filter(
    (v) => v.attendedSpecialCamp && v.campQuota === 'extra' && v.extraCertPermission === 'requested',
  ).length
  const pendingExtraMessages = messages.filter(
    (m) => m.status === 'pending' && m.requestType === 'extra_students',
  ).length

  res.json({
    totalUnits: units.length,
    totalColleges: new Set(units.map((u) => u.collegeName)).size,
    verifiedUnits: units.filter((u) => u.verificationStatus === 'verified').length,
    pendingUnits: units.filter((u) => u.verificationStatus === 'pending').length,
    pendingCamps: camps.filter((c) => c.status === 'pending').length,
    verifiedCamps: camps.filter((c) => c.status === 'verified').length,
    pendingActivities: activities.filter((a) => a.status === 'pending').length,
    verifiedActivities: activities.filter((a) => a.status === 'verified').length,
    pendingDocuments: documents.filter((d) => d.status === 'pending').length,
    pendingMessages: messages.filter((m) => m.status === 'pending').length,
    pendingExtraRequests: Math.max(pendingExtraMessages, pendingExtraVolunteers > 0 ? 1 : 0),
    pendingExtraVolunteers,
    totalVolunteersListed: volunteers.length,
    verifiedCertificatesReady: volunteers.filter(
      (v) =>
        v.verificationStatus === 'verified' &&
        v.attendedSpecialCamp &&
        (v.campQuota !== 'extra' || v.extraCertPermission === 'approved'),
    ).length,
    bloodDonationEvents: bloodEvents.length,
    bloodUnitsTotal: bloodEvents.reduce((s, a) => s + (a.bloodUnitsCollected || 0), 0),
    bloodParticipantsTotal: bloodEvents.reduce((s, a) => s + (a.participantsCount || 0), 0),
  })
})

function buildCampStudentsExcelBuffer(rows: CampAttendancePdfRow[]): Buffer {
  const sheetRows = rows.map((r, idx) => {
    const v: IVolunteer = r.volunteer
    return {
      'S.No': idx + 1,
      'Unit Code': r.unitCode,
      'College Name': r.collegeName,
      Region: r.region,
      District: r.district,
      'Camp Place': r.campPlace,
      'Camp Dates': r.campDates,
      'Student Name': v.name,
      'Register Number': v.registerNumber,
      Year: v.yearOfStudy,
      Branch: v.branch,
      'UMIS Number': v.umisNumber,
      Gender: v.gender,
      Community: v.community,
      'Blood Group': v.bloodGroup,
      'Camp Quota': v.campQuota === 'extra' ? 'Extra (>50)' : 'Regular (50 Cap)',
      'Extra Justification': v.extraReason || '-',
      'Extra Cert Permission':
        v.campQuota === 'extra'
          ? (v.extraCertPermission || 'not_requested').toUpperCase()
          : 'N/A (Regular)',
      'Verification Status': v.verificationStatus.toUpperCase(),
      'Certificate SL.NO.': v.certificateSlNo || '-',
    }
  })

  const ws = XLSX.utils.json_to_sheet(sheetRows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Camp Attended Students')
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer
}

async function collectCampStudentRows(opts: {
  unitCode?: string
  region?: string
  quota?: string
}): Promise<CampAttendancePdfRow[]> {
  const [{ items: units }, camps, volunteers] = await Promise.all([
    db.findUnits({ limit: 500 }),
    db.listCamps({}),
    db.listVolunteers({ unitCode: opts.unitCode }),
  ])
  const unitMap = new Map<string, IUnit>(units.map((u) => [u.unitCode, u]))
  const campMap = new Map<string, { place: string; dates: string }>()
  camps.forEach((c) => {
    if (!campMap.has(c.unitCode)) {
      campMap.set(c.unitCode, {
        place: c.adoptedVillage,
        dates: `${c.startDate} to ${c.endDate}`,
      })
    }
  })

  return volunteers
    .filter((v) => {
      if (!v.attendedSpecialCamp) return false
      if (opts.unitCode && v.unitCode !== opts.unitCode) return false
      const unit = unitMap.get(v.unitCode)
      if (opts.region && opts.region !== 'ALL' && unit?.region !== opts.region) return false
      if (opts.quota === 'regular' && v.campQuota === 'extra') return false
      if (opts.quota === 'extra' && v.campQuota !== 'extra') return false
      return true
    })
    .map((v) => {
      const unit = unitMap.get(v.unitCode)
      const camp = campMap.get(v.unitCode)
      return {
        unitCode: v.unitCode,
        collegeName: unit?.collegeName || `Unit ${v.unitCode}`,
        region: unit?.region || '-',
        district: unit?.district || '-',
        campPlace: camp?.place || unit?.adoptedVillage || '-',
        campDates: camp?.dates || `${v.campFrom} to ${v.campTo}`,
        volunteer: v,
      }
    })
}

// Per-unit Camp Attended Student List Downloads (Excel & PDF)
masterRouter.get('/units/:unitCode/camp-students.xlsx', async (req, res) => {
  const unitCode = paramStr(req.params.unitCode)
  const quota = typeof req.query.quota === 'string' ? req.query.quota : 'ALL'
  const rows = await collectCampStudentRows({ unitCode, quota })
  const buf = buildCampStudentsExcelBuffer(rows)
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Camp-Students-${unitCode}.xlsx"`,
  )
  res.send(buf)
})

masterRouter.get('/units/:unitCode/camp-students.pdf', async (req, res) => {
  const unitCode = paramStr(req.params.unitCode)
  const quota = typeof req.query.quota === 'string' ? req.query.quota : 'ALL'
  const unit = await db.findUnitByCode(unitCode)
  const rows = await collectCampStudentRows({ unitCode, quota })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Camp-Students-${unitCode}.pdf"`,
  )
  const pdf = buildCampAttendanceListPdf({
    title: unit ? `${unit.displayUnitName} (${unit.region} · ${unit.district})` : `Unit ${unitCode}`,
    subtitle: `Camp Place: ${rows[0]?.campPlace || unit?.adoptedVillage || '-'} · Camp Dates: ${rows[0]?.campDates || '-'}`,
    rows,
  })
  pdf.pipe(res)
})

// Statewide Camp Attended Student List Downloads (Excel & PDF)
masterRouter.get('/camps/students.xlsx', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : 'ALL'
  const quota = typeof req.query.quota === 'string' ? req.query.quota : 'ALL'
  const rows = await collectCampStudentRows({ region, quota })
  const buf = buildCampStudentsExcelBuffer(rows)
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="TN-NSS-Camp-Attended-Students-${region}.xlsx"`,
  )
  res.send(buf)
})

masterRouter.get('/camps/students.pdf', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : 'ALL'
  const quota = typeof req.query.quota === 'string' ? req.query.quota : 'ALL'
  const rows = await collectCampStudentRows({ region, quota })
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="TN-NSS-Camp-Attended-Students-${region}.pdf"`,
  )
  const pdf = buildCampAttendanceListPdf({
    title: `Statewide Camp Attended Students Roster · Region: ${region}`,
    subtitle: `Covers Regular (50 Cap) & Extra (>50) camp attendees across Anna University NSS Units`,
    rows,
  })
  pdf.pipe(res)
})

// GET /api/master/units - Full 400-unit directory enriched with PO contact, volunteer counts & camp place
masterRouter.get('/units', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const district = typeof req.query.district === 'string' ? req.query.district : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'unitCode'
  const sortOrder = req.query.sortOrder === 'desc' ? 'desc' : 'asc'
  const page = Number(req.query.page || 1)
  const limit = Number(req.query.limit || 25)

  const [result, allVols, allCamps, allMessages] = await Promise.all([
    db.findUnits({
      region,
      district,
      status,
      search,
      sortBy,
      sortOrder,
      page,
      limit,
    }),
    db.listVolunteers({}),
    db.listCamps({}),
    db.listMessages({ status: 'pending' }),
  ])

  const enriched = result.items.map((u) => {
    const uVols = allVols.filter((v) => v.unitCode === u.unitCode)
    const uCamps = allCamps.filter((c) => c.unitCode === u.unitCode)
    const latestCamp = uCamps[0]
    const pendingMsgs = allMessages.filter((m) => m.unitCode === u.unitCode).length
    return {
      ...u,
      volunteersCount: uVols.length,
      regularCampCount: uVols.filter((v) => v.attendedSpecialCamp && v.campQuota !== 'extra').length,
      extraCampCount: uVols.filter((v) => v.attendedSpecialCamp && v.campQuota === 'extra').length,
      campPlace: latestCamp?.adoptedVillage || u.adoptedVillage,
      campDates: latestCamp ? `${latestCamp.startDate} to ${latestCamp.endDate}` : 'Not scheduled',
      pendingMessagesCount: pendingMsgs,
    }
  })

  res.json({ items: enriched, total: result.total })
})

// GET /api/master/camps
masterRouter.get('/camps', async (req, res) => {
  const items = await db.listCamps({
    region: typeof req.query.region === 'string' ? req.query.region : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  })
  res.json(items)
})

// GET /api/master/documents
masterRouter.get('/documents', async (req, res) => {
  const items = await db.listDocuments({
    region: typeof req.query.region === 'string' ? req.query.region : undefined,
    docType: typeof req.query.docType === 'string' ? req.query.docType : undefined,
    status: typeof req.query.status === 'string' ? req.query.status : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  })
  res.json(items)
})

// GET /api/master/activities/search - Master smart search & sorting + auto-aggregated report metrics
masterRouter.get('/activities/search', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q : undefined
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const district = typeof req.query.district === 'string' ? req.query.district : undefined
  const category = typeof req.query.category === 'string' ? req.query.category : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const unitCode = typeof req.query.unitCode === 'string' ? req.query.unitCode : undefined
  const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'eventDate'
  const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc'

  const items = await db.listActivities({
    search,
    region,
    district,
    category,
    status,
    unitCode,
    sortBy,
    sortOrder,
  })

  const summary = {
    totalEvents: items.length,
    uniqueColleges: new Set(items.map((i) => i.collegeName)).size,
    uniqueUnits: new Set(items.map((i) => i.unitCode)).size,
    totalParticipants: items.reduce((s, i) => s + (i.participantsCount || 0), 0),
    totalBeneficiaries: items.reduce((s, i) => s + (i.beneficiariesCount || 0), 0),
    totalBloodUnits: items.reduce((s, i) => s + (i.bloodUnitsCollected || 0), 0),
    totalSaplings: items.reduce((s, i) => s + (i.saplingsPlanted || 0), 0),
  }

  res.json({ items, summary })
})

// GET /api/master/activities/consolidated-report.pdf
masterRouter.get('/activities/consolidated-report.pdf', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q : undefined
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const district = typeof req.query.district === 'string' ? req.query.district : undefined
  const category = typeof req.query.category === 'string' ? req.query.category : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined
  const sortBy = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'eventDate'
  const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc'

  const activities = await db.listActivities({
    search,
    region,
    district,
    category,
    status,
    sortBy,
    sortOrder,
  })

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Consolidated-Report-${(search || category || 'All').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf"`,
  )
  const pdf = buildConsolidatedActivityReportPdf({
    activities,
    queryText: search,
    region,
    category,
  })
  pdf.pipe(res)
})

// GET /api/master/activities/consolidated-report.xlsx
masterRouter.get('/activities/consolidated-report.xlsx', async (req, res) => {
  const search = typeof req.query.q === 'string' ? req.query.q : undefined
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const category = typeof req.query.category === 'string' ? req.query.category : undefined
  const status = typeof req.query.status === 'string' ? req.query.status : undefined

  const activities = await db.listActivities({ search, region, category, status })
  const rows = activities.map((a, idx) => ({
    'S.No': idx + 1,
    'Unit Code': a.unitCode,
    'College Name': a.collegeName,
    Region: a.region,
    District: a.district,
    Category: a.category,
    'Event Title': a.title,
    'Event Date': a.eventDate,
    Location: a.location,
    'Participants Count': a.participantsCount,
    'Beneficiaries Count': a.beneficiariesCount,
    'Blood Units Collected': a.bloodUnitsCollected,
    'Saplings Planted': a.saplingsPlanted,
    Status: a.status.toUpperCase(),
  }))

  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Consolidated Report')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  )
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Consolidated-Report.xlsx"`,
  )
  res.send(buf)
})

// ---------- MASTER VERIFICATION ACTIONS ----------
masterRouter.patch('/verify/unit/:unitCode', async (req: AuthedRequest, res) => {
  const status = req.body.status as VerificationStatus
  const remarks = String(req.body.remarks || '')
  const verifyVolunteersToo = Boolean(req.body.verifyVolunteersToo)

  const unit = await db.updateUnit(paramStr(req.params.unitCode), {
    verificationStatus: status,
    masterRemarks: remarks,
    verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
    verifiedBy: req.user!.name,
  })
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }

  let volunteers = undefined
  if (verifyVolunteersToo && (status === 'verified' || status === 'changes_requested')) {
    volunteers = await db.verifyUnitVolunteers(unit.unitCode, status, false)
    await db.resolveUnitMessages(
      unit.unitCode,
      status,
      remarks || `Unit & regular camp students ${status}.`,
      'unit_camp',
    )
  }

  res.json({ unit, volunteers })
})

// Explicit Master verification & certificate permission for Extra Camp Students (>50 quota)
masterRouter.patch('/verify/extra-students/:unitCode', async (req: AuthedRequest, res) => {
  const unitCode = paramStr(req.params.unitCode)
  const status = (req.body.status as 'verified' | 'changes_requested') || 'verified'
  const remarks =
    String(req.body.remarks || '').trim() ||
    (status === 'verified'
      ? 'Extra camp student certificate permission granted by State NSS Master Coordinator.'
      : 'Extra student request needs supporting principal endorsement.')
  const volunteerIds = Array.isArray(req.body.volunteerIds)
    ? (req.body.volunteerIds as string[]).map(String)
    : undefined

  const vols = await db.listVolunteers({ unitCode })
  const extraVols = vols.filter((v) => v.attendedSpecialCamp && v.campQuota === 'extra')
  if (extraVols.length === 0) {
    res.status(404).json({ error: 'No Extra camp students found in this unit.' })
    return
  }

  const anyRequested = extraVols.some(
    (v) => v.extraCertRequested || (v.extraCertPermission && v.extraCertPermission !== 'not_requested'),
  )
  if (status === 'verified' && !anyRequested) {
    res.status(400).json({
      error:
        'PO must first send a Certificate Request for these Extra students before Master can grant permission.',
    })
    return
  }

  const updated = await db.grantExtraStudentsPermission(
    unitCode,
    status,
    remarks,
    req.user!.name,
    volunteerIds,
  )
  await db.resolveUnitMessages(unitCode, status, remarks, 'extra_students')
  res.json({ volunteers: updated })
})

// Individual volunteer verify/reject inside Unit Deep-Dive
masterRouter.patch('/verify/volunteer/:id', async (req: AuthedRequest, res) => {
  const status = req.body.status as VerificationStatus
  const vol = await db.findVolunteerById(paramStr(req.params.id))
  if (!vol) {
    res.status(404).json({ error: 'Volunteer not found' })
    return
  }

  if (
    vol.campQuota === 'extra' &&
    status === 'verified' &&
    !vol.extraCertRequested &&
    (!vol.extraCertPermission || vol.extraCertPermission === 'not_requested')
  ) {
    res.status(400).json({
      error:
        'Extra student certificate permission must first be requested by the Unit PO before Master approval.',
    })
    return
  }

  let sl = vol.certificateSlNo
  if (status === 'verified' && (!sl || !/^2026\d{5,}$/.test(sl))) {
    const nextNum = (await db.getMaxCertificateNumber()) + 1
    sl = String(nextNum)
  }
  const extraPatch =
    vol.campQuota === 'extra'
      ? {
          extraCertPermission: (status === 'verified' ? 'approved' : 'rejected') as
            | 'approved'
            | 'rejected',
          extraPermissionGrantedAt: new Date().toISOString(),
          extraPermissionGrantedBy: req.user!.name,
          extraMasterRemarks: String(req.body.remarks || ''),
        }
      : {}

  const updated = await db.updateVolunteer(vol._id, {
    verificationStatus: status,
    certificateSlNo: status === 'verified' ? sl : undefined,
    certificateIssuedAt: status === 'verified' ? new Date().toISOString() : undefined,
    ...extraPatch,
  })
  res.json(updated)
})

// Verification Messages Inbox
masterRouter.get('/messages', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : 'ALL'
  const items = await db.listMessages({ status })
  res.json(items)
})

masterRouter.patch('/messages/:id', async (req: AuthedRequest, res) => {
  const status = req.body.status as VerificationStatus
  const masterReply = String(req.body.masterReply || '')
  const msg = await db.updateMessage(paramStr(req.params.id), {
    status,
    masterReply,
    resolvedAt: new Date().toISOString(),
  })
  if (!msg) {
    res.status(404).json({ error: 'Message not found' })
    return
  }
  if (status === 'verified' || status === 'changes_requested') {
    if (msg.requestType === 'extra_students') {
      await db.grantExtraStudentsPermission(
        msg.unitCode,
        status,
        masterReply || 'Extra student certificates verified & permission granted.',
        req.user!.name,
      )
    } else {
      await db.updateUnit(msg.unitCode, {
        verificationStatus: status,
        masterRemarks: masterReply || msg.message,
        verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
        verifiedBy: req.user!.name,
      })
      await db.verifyUnitVolunteers(msg.unitCode, status, false)
    }
  }
  res.json(msg)
})

masterRouter.patch('/verify/camp/:id', async (req: AuthedRequest, res) => {
  const status = req.body.status as VerificationStatus
  const remarks = String(req.body.remarks || '')
  const camp = await db.updateCamp(paramStr(req.params.id), {
    status,
    masterRemarks: remarks,
    verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
    verifiedBy: req.user!.name,
  })
  if (!camp) {
    res.status(404).json({ error: 'Special Camp record not found' })
    return
  }

  // When Master verifies Special Camp, unlock certificates for that unit's volunteers automatically
  if (status === 'verified') {
    await db.updateUnit(camp.unitCode, {
      verificationStatus: 'verified',
      verifiedAt: new Date().toISOString(),
      verifiedBy: req.user!.name,
    })
    await db.verifyUnitVolunteers(camp.unitCode, 'verified')
  }
  res.json(camp)
})

masterRouter.patch('/verify/activity/:id', async (req: AuthedRequest, res) => {
  const { status, remarks, isFeaturedPublic } = req.body as {
    status?: VerificationStatus
    remarks?: string
    isFeaturedPublic?: boolean
  }
  const patch: Record<string, unknown> = {}
  if (status) {
    patch.status = status
    patch.verifiedAt = status === 'verified' ? new Date().toISOString() : undefined
    patch.verifiedBy = req.user!.name
  }
  if (remarks !== undefined) patch.masterRemarks = remarks
  if (isFeaturedPublic !== undefined) patch.isFeaturedPublic = isFeaturedPublic

  const updated = await db.updateActivity(paramStr(req.params.id), patch)
  if (!updated) {
    res.status(404).json({ error: 'Activity not found' })
    return
  }
  res.json(updated)
})

masterRouter.patch('/verify/document/:id', async (req: AuthedRequest, res) => {
  const status = req.body.status as VerificationStatus
  const remarks = String(req.body.remarks || '')
  const updated = await db.updateDocument(paramStr(req.params.id), {
    status,
    masterRemarks: remarks,
    verifiedAt: status === 'verified' ? new Date().toISOString() : undefined,
    verifiedBy: req.user!.name,
  })
  if (!updated) {
    res.status(404).json({ error: 'Document not found' })
    return
  }
  res.json(updated)
})

// ---------- NO-CODE PUBLIC PAGE CMS EDITOR ----------
masterRouter.put('/cms/site-config', async (req, res) => {
  const current = await db.getSiteConfig()
  const body = req.body || {}
  const merged = {
    ...(current ?? {}),
    ...body,
    footerContact: {
      ...(current?.footerContact ?? {}),
      ...(body.footerContact ?? {}),
    },
    certificateSignatures: {
      ...(current?.certificateSignatures ?? {}),
      ...(body.certificateSignatures ?? {}),
    },
    themeSettings: {
      ...(current?.themeSettings ?? {}),
      ...(body.themeSettings ?? {}),
    },
  }
  delete merged._id
  delete merged.updatedAt
  const saved = await db.upsertSiteConfig(merged)
  res.json(saved)
})

masterRouter.post('/cms/upload', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'File is required' })
    return
  }
  res.json({
    url: `/uploads/${req.file.filename}`,
    fileName: req.file.originalname,
  })
})

masterRouter.get('/cms/news', async (_req, res) => {
  const items = await db.listNews(false)
  res.json(items)
})

masterRouter.post('/cms/news', async (req, res) => {
  const { title, tamilTitle, category, summary, body, publishedDate, pinned, isPublished, attachmentUrl, cardColor } =
    req.body
  if (!title || !summary) {
    res.status(400).json({ error: 'News title and summary are required' })
    return
  }
  const item = await db.createNews({
    title,
    tamilTitle: tamilTitle || '',
    category: category || 'Announcement',
    summary,
    body: body || summary,
    publishedDate: publishedDate || new Date().toISOString().slice(0, 10),
    pinned: Boolean(pinned),
    isPublished: isPublished ?? true,
    attachmentUrl: attachmentUrl || undefined,
    cardColor: cardColor || 'white',
  })
  res.status(201).json(item)
})

masterRouter.put('/cms/news/:id', async (req, res) => {
  const updated = await db.updateNews(paramStr(req.params.id), req.body)
  if (!updated) {
    res.status(404).json({ error: 'News item not found' })
    return
  }
  res.json(updated)
})

masterRouter.delete('/cms/news/:id', async (req, res) => {
  const ok = await db.deleteNews(paramStr(req.params.id))
  if (!ok) {
    res.status(404).json({ error: 'News item not found' })
    return
  }
  res.json({ deleted: true })
})
