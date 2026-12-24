import { Router } from 'express'
import XLSX from 'xlsx'
import { db } from '../db/repository.js'
import { type AuthedRequest, paramStr, requireAuth, requireUnitAccess } from '../middleware/auth.js'
import { upload } from '../middleware/upload.js'
import type { DocumentType, IVolunteer } from '../models/schemas.js'
import {
  buildSingleActivityPdf,
  buildUnitDossierPdf,
  buildVolunteerCertificatePdf,
} from '../services/pdfService.js'

export const unitsRouter = Router()

unitsRouter.use(requireAuth)

// GET /api/units/:unitCode - Full details for owning unit or master
unitsRouter.get('/:unitCode', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'NSS unit not found' })
    return
  }
  const [volunteers, camps, activities, documents, messages] = await Promise.all([
    db.listVolunteers({ unitCode: unit.unitCode }),
    db.listCamps({ unitCode: unit.unitCode }),
    db.listActivities({ unitCode: unit.unitCode }),
    db.listDocuments({ unitCode: unit.unitCode }),
    db.listMessages({ unitCode: unit.unitCode }),
  ])
  res.json({ unit, volunteers, camps, activities, documents, messages })
})

// PUT /api/units/:unitCode - Update unit profile / enrollment summary
unitsRouter.put('/:unitCode', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'NSS unit not found' })
    return
  }
  const allowedFields = [
    'poName',
    'poPhone',
    'poTrained',
    'principalName',
    'address',
    'adoptedVillage',
    'unitType',
    'enrolledTotal',
    'campStrength',
    'enrollmentSummary',
    'grantReceived',
  ] as const

  const patch: Record<string, unknown> = {}
  for (const k of allowedFields) {
    if (req.body[k] !== undefined) patch[k] = req.body[k]
  }

  const updated = await db.updateUnit(unit.unitCode, patch)
  res.json(updated)
})

// ---------- VOLUNTEERS ----------
unitsRouter.get('/:unitCode/volunteers', requireUnitAccess, async (req, res) => {
  const items = await db.listVolunteers({
    unitCode: paramStr(req.params.unitCode),
    bloodGroup: typeof req.query.bloodGroup === 'string' ? req.query.bloodGroup : undefined,
    search: typeof req.query.search === 'string' ? req.query.search : undefined,
  })
  res.json(items)
})

unitsRouter.post('/:unitCode/volunteers', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }
  const existing = await db.listVolunteers({ unitCode: unit.unitCode })
  const payload = req.body as Partial<IVolunteer>
  if (!payload.name || !payload.registerNumber) {
    res.status(400).json({ error: 'Student name and register number are required' })
    return
  }

  const attended = payload.attendedSpecialCamp ?? true
  const quota: 'regular' | 'extra' = payload.campQuota === 'extra' ? 'extra' : 'regular'
  const regularCampCount = existing.filter(
    (v) => v.attendedSpecialCamp && v.campQuota !== 'extra',
  ).length

  if (attended && quota === 'regular' && regularCampCount >= 50) {
    res.status(400).json({
      error:
        'Regular Special Camp capacity (50 students) is full for this unit. Add additional camp students under the separate "Extra Camp Student" option.',
    })
    return
  }
  if (attended && quota === 'extra' && !String(payload.extraReason || '').trim()) {
    res.status(400).json({
      error: 'Please enter a brief justification / approval note for adding an Extra camp student beyond 50.',
    })
    return
  }

  const created = await db.insertVolunteers([
    {
      unitCode: unit.unitCode,
      academicYear: payload.academicYear || '2025-26',
      sNo: payload.sNo || existing.length + 1,
      name: payload.name,
      registerNumber: payload.registerNumber,
      yearOfStudy: payload.yearOfStudy || '2nd Year',
      branch: payload.branch || 'B.E.',
      dob: payload.dob || '',
      umisNumber: payload.umisNumber || '',
      gender: payload.gender || 'Male',
      community: payload.community || 'OC',
      minority: payload.minority || 'No',
      bloodGroup: payload.bloodGroup || 'O+',
      aadhaarMasked: payload.aadhaarMasked || 'XXXX-XXXX-0000',
      attendedSpecialCamp: attended,
      campQuota: quota,
      extraReason: quota === 'extra' ? String(payload.extraReason || '').trim() : '',
      verificationRequested: Boolean(payload.verificationRequested),
      extraCertRequested: false,
      extraCertPermission: 'not_requested',
      serviceFrom: payload.serviceFrom || '01-07-2024',
      serviceTo: payload.serviceTo || '31-03-2026',
      campFrom: payload.campFrom || '06-01-2026',
      campTo: payload.campTo || '12-01-2026',
      verificationStatus: 'pending',
    },
  ])
  res.status(201).json(created[0])
})

unitsRouter.patch('/:unitCode/volunteers/:id', requireUnitAccess, async (req, res) => {
  const unitCode = paramStr(req.params.unitCode)
  const vol = await db.findVolunteerById(paramStr(req.params.id))
  if (!vol || vol.unitCode !== unitCode) {
    res.status(404).json({ error: 'Volunteer not found' })
    return
  }
  const existing = await db.listVolunteers({ unitCode })
  const nextAttended = req.body.attendedSpecialCamp ?? vol.attendedSpecialCamp
  const nextQuota: 'regular' | 'extra' =
    req.body.campQuota === 'extra'
      ? 'extra'
      : req.body.campQuota === 'regular'
        ? 'regular'
        : (vol.campQuota ?? 'regular')

  const otherRegularCount = existing.filter(
    (v) => v._id !== vol._id && v.attendedSpecialCamp && v.campQuota !== 'extra',
  ).length
  if (nextAttended && nextQuota === 'regular' && otherRegularCount >= 50) {
    res.status(400).json({
      error: 'Regular Special Camp limit (50 students) reached. Switch quota to Extra.',
    })
    return
  }

  const updated = await db.updateVolunteer(vol._id, {
    attendedSpecialCamp: Boolean(nextAttended),
    campQuota: nextQuota,
    extraReason: req.body.extraReason !== undefined ? String(req.body.extraReason) : vol.extraReason,
    extraCertRequested:
      nextQuota === 'extra' && vol.campQuota !== 'extra' ? false : vol.extraCertRequested,
    extraCertPermission:
      nextQuota === 'extra' && vol.campQuota !== 'extra'
        ? 'not_requested'
        : vol.extraCertPermission,
  })
  res.json(updated)
})

// Import Excel matching official 'Volunters Name List 2025-26 _100 count.xlsx'
unitsRouter.post(
  '/:unitCode/volunteers/import-excel',
  requireUnitAccess,
  upload.single('file'),
  async (req, res) => {
    const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
    if (!unit) {
      res.status(404).json({ error: 'Unit not found' })
      return
    }
    if (!req.file) {
      res.status(400).json({ error: 'Excel/CSV file is required' })
      return
    }
    try {
      const existing = await db.listVolunteers({ unitCode: unit.unitCode })
      const replaceMode = req.body.replace === 'true'
      const quotaMode = String(req.body.quotaMode || 'auto')
      const extraReason = String(req.body.extraReason || 'Bulk uploaded under Extra Camp quota')
      let currentRegCount = replaceMode
        ? 0
        : existing.filter((v) => v.attendedSpecialCamp && v.campQuota !== 'extra').length

      const wb = XLSX.readFile(req.file.path)
      const ws = wb.Sheets[wb.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '' })

      const parsed: Array<Omit<IVolunteer, '_id' | 'createdAt'>> = []
      for (const r of rows) {
        if (!Array.isArray(r) || r.length < 3) continue
        const sNoCell = String(r[0] ?? '').trim()
        const name = String(r[1] ?? '').trim()
        const reg = String(r[2] ?? '').trim()
        if (!/^\d+$/.test(sNoCell) || !name) continue

        const maleFlag = String(r[7] ?? '').trim().toLowerCase()
        const femaleFlag = String(r[8] ?? '').trim().toLowerCase()
        let gender: 'Male' | 'Female' | 'Other' = 'Male'
        if (femaleFlag && !['0', 'no', 'false', ''].includes(femaleFlag)) gender = 'Female'
        else if (maleFlag === 'female' || maleFlag === 'f') gender = 'Female'

        const scFlag = String(r[9] ?? '').trim()
        const stFlag = String(r[10] ?? '').trim()
        const obcFlag = String(r[11] ?? '').trim()
        let community: IVolunteer['community'] = 'OC'
        if (scFlag && !['no', '0'].includes(scFlag.toLowerCase())) community = 'SC'
        else if (stFlag && !['no', '0'].includes(stFlag.toLowerCase())) community = 'ST'
        else if (obcFlag && !['no', '0'].includes(obcFlag.toLowerCase())) community = 'OBC'

        const rawAadhaar = String(r[14] ?? '').replace(/\s+/g, '')
        const aadhaarMasked =
          rawAadhaar.length >= 4 ? `XXXX-XXXX-${rawAadhaar.slice(-4)}` : 'XXXX-XXXX-0000'

        const isExtra = quotaMode === 'extra' || currentRegCount >= 50
        if (!isExtra) currentRegCount += 1

        parsed.push({
          unitCode: unit.unitCode,
          academicYear: '2025-26',
          sNo: Number(sNoCell),
          name,
          registerNumber: reg || `REG-${sNoCell}`,
          yearOfStudy: String(r[3] ?? '1st Year').trim() || '1st Year',
          branch: String(r[4] ?? '').trim() || 'B.E.',
          dob: String(r[5] ?? '').trim(),
          umisNumber: String(r[6] ?? '').trim(),
          gender,
          community,
          minority: String(r[12] ?? 'No').trim().toLowerCase().startsWith('y') ? 'Yes' : 'No',
          bloodGroup: String(r[13] ?? 'O+').trim() || 'O+',
          aadhaarMasked,
          attendedSpecialCamp: true,
          campQuota: isExtra ? 'extra' : 'regular',
          extraReason: isExtra ? extraReason : '',
          extraCertRequested: false,
          extraCertPermission: 'not_requested',
          serviceFrom: '01-07-2024',
          serviceTo: '31-03-2026',
          campFrom: '06-01-2026',
          campTo: '12-01-2026',
          verificationStatus: 'pending',
        })
      }

      if (parsed.length === 0) {
        res.status(400).json({
          error:
            'No volunteer rows detected. Ensure S.No (numeric) is in column A, Student Name in column B, and Register No. in column C.',
        })
        return
      }

      const saved = replaceMode
        ? await db.replaceUnitVolunteers(unit.unitCode, parsed)
        : await db.insertVolunteers(parsed)

      res.json({ importedCount: saved.length, volunteers: saved })
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Unable to parse Excel file',
      })
    }
  },
)

unitsRouter.delete('/:unitCode/volunteers/:id', requireUnitAccess, async (req, res) => {
  const ok = await db.deleteVolunteer(paramStr(req.params.id))
  if (!ok) {
    res.status(404).json({ error: 'Volunteer not found' })
    return
  }
  res.json({ deleted: true })
})

// ---------- SPECIAL CAMPS ----------
unitsRouter.get('/:unitCode/camps', requireUnitAccess, async (req, res) => {
  const camps = await db.listCamps({ unitCode: paramStr(req.params.unitCode) })
  res.json(camps)
})

unitsRouter.post(
  '/:unitCode/camps',
  requireUnitAccess,
  upload.fields([
    { name: 'proposalFile', maxCount: 1 },
    { name: 'completionReportFile', maxCount: 1 },
  ]),
  async (req, res) => {
    const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
    if (!unit) {
      res.status(404).json({ error: 'Unit not found' })
      return
    }
    const files = (req.files || {}) as Record<string, Express.Multer.File[]>
    const propFile = files.proposalFile?.[0]
    const compFile = files.completionReportFile?.[0]

    const startDate = String(req.body.startDate || '').trim()
    const endDate = String(req.body.endDate || '').trim()
    const adoptedVillage = String(req.body.adoptedVillage || unit.adoptedVillage || '').trim()
    if (!adoptedVillage || !startDate || !endDate) {
      res.status(400).json({ error: 'Camp place (adopted village), From date, and To date are required.' })
      return
    }
    const startMs = Date.parse(startDate)
    const endMs = Date.parse(endDate)
    if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
      res.status(400).json({ error: 'Invalid Special Camp dates. End date must be after start date.' })
      return
    }
    const computedDays = Math.floor((endMs - startMs) / 86400000) + 1
    if (computedDays < 7) {
      res.status(400).json({
        error: `Special Camp must span a minimum of 7 days (selected range is ${computedDays} day${computedDays === 1 ? '' : 's'}).`,
      })
      return
    }
    const plannedCampers = Number(req.body.plannedCampers || 50)
    if (plannedCampers > 50) {
      res.status(400).json({
        error: 'Regular Special Camp capacity is maximum 50 students per unit. Add additional campers under Extra Camp Students.',
      })
      return
    }

    let plannedActivities = []
    if (req.body.plannedActivities) {
      try {
        plannedActivities =
          typeof req.body.plannedActivities === 'string'
            ? JSON.parse(req.body.plannedActivities)
            : req.body.plannedActivities
      } catch {
        plannedActivities = []
      }
    }

    const camp = await db.createCamp({
      unitCode: unit.unitCode,
      collegeName: unit.collegeName,
      region: unit.region,
      district: unit.district,
      academicYear: req.body.academicYear || '2025-26',
      theme: req.body.theme || 'Youth for My Bharat & Digital Literacy',
      adoptedVillage,
      panchayatUnion: req.body.panchayatUnion || '',
      venueAddress: req.body.venueAddress || '',
      contactPerson: req.body.contactPerson || '',
      contactPhone: req.body.contactPhone || '',
      distanceKm: Number(req.body.distanceKm || 15),
      conveyanceMode: req.body.conveyanceMode || 'College Bus',
      fareAmount: Number(req.body.fareAmount || 0),
      startDate,
      endDate,
      durationDays: computedDays,
      plannedCampers,
      deputedStaff: req.body.deputedStaff || '',
      plannedActivities,
      proposalFileUrl: propFile ? `/uploads/${propFile.filename}` : undefined,
      proposalFileName: propFile?.originalname,
      completionReportFileUrl: compFile ? `/uploads/${compFile.filename}` : undefined,
      completionReportFileName: compFile?.originalname,
      status: 'pending',
      masterRemarks: '',
    })

    // Sync camp dates onto unit's volunteers so certificates carry exact camp dates
    if (camp.startDate && camp.endDate) {
      const vols = await db.listVolunteers({ unitCode: unit.unitCode })
      await Promise.all(
        vols.map((v) =>
          db.updateVolunteer(v._id, { campFrom: camp.startDate, campTo: camp.endDate }),
        ),
      )
    }

    res.status(201).json(camp)
  },
)

// ---------- PO -> MASTER VERIFICATION MESSAGE ----------
unitsRouter.get('/:unitCode/messages', requireUnitAccess, async (req, res) => {
  const list = await db.listMessages({ unitCode: paramStr(req.params.unitCode) })
  res.json(list)
})

unitsRouter.post('/:unitCode/request-verification', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }
  const messageText = String(req.body.message || '').trim()
  if (!messageText) {
    res.status(400).json({ error: 'Please write a short verification message for the Master Coordinator.' })
    return
  }
  const [vols, camps] = await Promise.all([
    db.listVolunteers({ unitCode: unit.unitCode }),
    db.listCamps({ unitCode: unit.unitCode }),
  ])
  const regularCampCount = vols.filter(
    (v) => v.attendedSpecialCamp && v.campQuota !== 'extra',
  ).length
  const extraCampCount = vols.filter(
    (v) => v.attendedSpecialCamp && v.campQuota === 'extra',
  ).length

  await Promise.all(
    vols
      .filter((v) => v.attendedSpecialCamp)
      .map((v) => db.updateVolunteer(v._id, { verificationRequested: true })),
  )

  const latestCamp = camps[0]
  const created = await db.createMessage({
    unitCode: unit.unitCode,
    collegeName: unit.collegeName,
    region: unit.region,
    district: unit.district,
    poName: unit.poName,
    poPhone: unit.poPhone,
    message: messageText,
    requestType: 'unit_camp',
    regularCampCount,
    extraCampCount,
    campPlace: latestCamp?.adoptedVillage || unit.adoptedVillage,
    campDates: latestCamp ? `${latestCamp.startDate} to ${latestCamp.endDate}` : 'Pending Camp Dates',
    status: 'pending',
    masterReply: '',
  })
  res.status(201).json(created)
})

// PO sends dedicated certificate permission request for Extra Camp Students (>50 quota)
unitsRouter.post('/:unitCode/request-extra-certificates', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }
  const messageText = String(req.body.message || '').trim()
  if (!messageText) {
    res.status(400).json({
      error: 'Please enter a reason / request note for Master permission to issue Extra Student certificates.',
    })
    return
  }

  const [vols, camps] = await Promise.all([
    db.listVolunteers({ unitCode: unit.unitCode }),
    db.listCamps({ unitCode: unit.unitCode }),
  ])
  const extraVols = vols.filter((v) => v.attendedSpecialCamp && v.campQuota === 'extra')
  if (extraVols.length === 0) {
    res.status(400).json({ error: 'No Extra Camp Students found in this unit to request certificates for.' })
    return
  }

  const reqIds = Array.isArray(req.body.volunteerIds)
    ? new Set((req.body.volunteerIds as string[]).map(String))
    : null
  const targets = reqIds ? extraVols.filter((v) => reqIds.has(v._id)) : extraVols

  await Promise.all(
    targets
      .filter((v) => v.extraCertPermission !== 'approved')
      .map((v) =>
        db.updateVolunteer(v._id, {
          verificationRequested: true,
          extraCertRequested: true,
          extraCertPermission: 'requested',
        }),
      ),
  )

  const latestCamp = camps[0]
  const created = await db.createMessage({
    unitCode: unit.unitCode,
    collegeName: unit.collegeName,
    region: unit.region,
    district: unit.district,
    poName: unit.poName,
    poPhone: unit.poPhone,
    message: messageText,
    requestType: 'extra_students',
    regularCampCount: vols.filter((v) => v.attendedSpecialCamp && v.campQuota !== 'extra').length,
    extraCampCount: targets.length,
    campPlace: latestCamp?.adoptedVillage || unit.adoptedVillage,
    campDates: latestCamp ? `${latestCamp.startDate} to ${latestCamp.endDate}` : 'Pending Camp Dates',
    status: 'pending',
    masterReply: '',
  })
  res.status(201).json(created)
})

// ---------- ACTIVITIES / EVENT REPORTS ----------
unitsRouter.get('/:unitCode/activities', requireUnitAccess, async (req, res) => {
  const items = await db.listActivities({ unitCode: paramStr(req.params.unitCode) })
  res.json(items)
})

unitsRouter.post(
  '/:unitCode/activities',
  requireUnitAccess,
  upload.fields([
    { name: 'filledForm', maxCount: 1 },
    { name: 'photos', maxCount: 6 },
  ]),
  async (req, res) => {
    const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
    if (!unit) {
      res.status(404).json({ error: 'Unit not found' })
      return
    }
    const files = (req.files || {}) as Record<string, Express.Multer.File[]>
    const formFile = files.filledForm?.[0]
    const photoFiles = files.photos ?? []

    const title = String(req.body.title || '').trim()
    const category = String(req.body.category || 'Community Service').trim()
    if (!title) {
      res.status(400).json({ error: 'Activity title is required' })
      return
    }

    const kwRaw = String(req.body.keywords || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    const keywords = Array.from(
      new Set([
        ...kwRaw,
        category.toLowerCase(),
        ...(category.toLowerCase().includes('blood') ? ['blood', 'blood donated', 'blood donation'] : []),
      ]),
    )

    const act = await db.createActivity({
      unitCode: unit.unitCode,
      collegeName: unit.collegeName,
      region: unit.region,
      district: unit.district,
      title,
      category,
      keywords,
      eventDate: req.body.eventDate || new Date().toISOString().slice(0, 10),
      location: req.body.location || unit.district,
      participantsCount: Number(req.body.participantsCount || 0),
      beneficiariesCount: Number(req.body.beneficiariesCount || 0),
      bloodUnitsCollected: Number(req.body.bloodUnitsCollected || 0),
      saplingsPlanted: Number(req.body.saplingsPlanted || 0),
      description: String(req.body.description || ''),
      highlights: String(req.body.highlights || ''),
      photoUrls: photoFiles.map((f) => `/uploads/${f.filename}`),
      filledFormUrl: formFile ? `/uploads/${formFile.filename}` : undefined,
      filledFormName: formFile?.originalname,
      status: 'pending',
      isFeaturedPublic: false,
      masterRemarks: '',
    })

    res.status(201).json(act)
  },
)

unitsRouter.delete('/:unitCode/activities/:id', requireUnitAccess, async (req, res) => {
  const act = await db.findActivityById(paramStr(req.params.id))
  if (!act || act.unitCode !== paramStr(req.params.unitCode)) {
    res.status(404).json({ error: 'Activity not found' })
    return
  }
  await db.deleteActivity(act._id)
  res.json({ deleted: true })
})

// ---------- DOCUMENTS (UC REPORTS, STAMPED RECEIPTS, ENROLLMENT SHEETS) ----------
unitsRouter.get('/:unitCode/documents', requireUnitAccess, async (req, res) => {
  const docs = await db.listDocuments({ unitCode: paramStr(req.params.unitCode) })
  res.json(docs)
})

unitsRouter.post(
  '/:unitCode/documents',
  requireUnitAccess,
  upload.single('file'),
  async (req, res) => {
    const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
    if (!unit) {
      res.status(404).json({ error: 'Unit not found' })
      return
    }
    if (!req.file) {
      res.status(400).json({ error: 'Document file is required' })
      return
    }
    const created = await db.createDocument({
      unitCode: unit.unitCode,
      collegeName: unit.collegeName,
      region: unit.region,
      district: unit.district,
      docType: (req.body.docType as DocumentType) || 'other',
      academicYear: req.body.academicYear || '2025-26',
      title: req.body.title || req.file.originalname,
      fileUrl: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      amountRs: req.body.amountRs ? Number(req.body.amountRs) : undefined,
      notes: req.body.notes || '',
      status: 'pending',
      masterRemarks: '',
    })
    res.status(201).json(created)
  },
)

// ---------- PDF EXPORTS (BOTH UNIT PO & MASTER) ----------
unitsRouter.get('/:unitCode/dossier.pdf', requireUnitAccess, async (req, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }
  const [volunteers, camps, activities] = await Promise.all([
    db.listVolunteers({ unitCode: unit.unitCode }),
    db.listCamps({ unitCode: unit.unitCode }),
    db.listActivities({ unitCode: unit.unitCode }),
  ])
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Unit-${unit.unitCode}-Record.pdf"`,
  )
  const pdf = buildUnitDossierPdf({ unit, volunteers, camps, activities })
  pdf.pipe(res)
})

function normalizeIsoDate(raw?: string): string {
  const s = (raw || '').trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const ddmmyyyy = s.match(/^(\d{2})-(\d{2})-(\d{4})$/)
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`
  return ''
}

unitsRouter.get('/:unitCode/certificates.pdf', requireUnitAccess, async (req: AuthedRequest, res) => {
  const unit = await db.findUnitByCode(paramStr(req.params.unitCode))
  if (!unit) {
    res.status(404).json({ error: 'Unit not found' })
    return
  }

  const isMasterPreview = req.user?.role === 'master' && req.query.preview === '1'
  const volunteerId = typeof req.query.volunteerId === 'string' ? req.query.volunteerId : undefined
  const todayIso = new Date().toISOString().slice(0, 10)

  const [camps, allVolunteers] = await Promise.all([
    db.listCamps({ unitCode: unit.unitCode }),
    db.listVolunteers({ unitCode: unit.unitCode }),
  ])

  const completedVerifiedCamp = camps.find(
    (c) => c.status === 'verified' && normalizeIsoDate(c.endDate) && normalizeIsoDate(c.endDate) <= todayIso,
  )

  if (!isMasterPreview && !completedVerifiedCamp) {
    const ongoingVerifiedCamp = camps.find(
      (c) => c.status === 'verified' && normalizeIsoDate(c.endDate) > todayIso,
    )
    res.status(403).json({
      error: ongoingVerifiedCamp
        ? `Certificates unlock only after completing the 7-day Special Camp (ends ${ongoingVerifiedCamp.endDate}).`
        : 'Certificates can only be downloaded after completing a Master-verified 7-day Special Camp.',
    })
    return
  }

  let volunteers = allVolunteers
  if (volunteerId) {
    volunteers = volunteers.filter((v) => v._id === volunteerId)
  } else if (isMasterPreview) {
    const verifiedCampers = volunteers.filter(
      (v) => v.attendedSpecialCamp && v.verificationStatus === 'verified',
    )
    volunteers = verifiedCampers.length > 0 ? verifiedCampers : volunteers.slice(0, 5)
  } else {
    volunteers = volunteers.filter(
      (v) =>
        v.attendedSpecialCamp &&
        v.verificationStatus === 'verified' &&
        (v.campQuota !== 'extra' || v.extraCertPermission === 'approved'),
    )
  }

  if (volunteers.length === 0) {
    res.status(403).json({
      error:
        'No permitted/verified special-camp volunteers ready for certificate download (Extra students require separate Master permission after PO request).',
    })
    return
  }
  const single = volunteers[0]
  if (!isMasterPreview && volunteerId) {
    if (single.campQuota === 'extra' && single.extraCertPermission !== 'approved') {
      res.status(403).json({
        error:
          single.extraCertPermission === 'requested'
            ? 'Extra student certificate permission is awaiting Master Coordinator verification & approval.'
            : 'Extra student certificate requires PO to send an Extra Student Certificate Request and Master permission before downloading.',
      })
      return
    }
    if (single.verificationStatus !== 'verified' && req.user?.role !== 'master') {
      res.status(403).json({
        error:
          'Volunteer record must be verified by the Master NSS Coordinator after camp completion before certificate download.',
      })
      return
    }
  }

  const siteCfg = await db.getSiteConfig()
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `${isMasterPreview ? 'inline' : 'attachment'}; filename="NSS-Certificates-${unit.unitCode}${volunteerId ? `-${single.registerNumber}` : ''}.pdf"`,
  )
  const pdf = buildVolunteerCertificatePdf(volunteers, unit, siteCfg)
  pdf.pipe(res)
})

unitsRouter.get('/:unitCode/activities/:id/report.pdf', requireUnitAccess, async (req, res) => {
  const act = await db.findActivityById(paramStr(req.params.id))
  if (!act || act.unitCode !== paramStr(req.params.unitCode)) {
    res.status(404).json({ error: 'Activity not found' })
    return
  }
  const unit = await db.findUnitByCode(act.unitCode)
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="NSS-Activity-${act.unitCode}-${act.eventDate}.pdf"`,
  )
  const pdf = buildSingleActivityPdf(act, unit)
  pdf.pipe(res)
})
