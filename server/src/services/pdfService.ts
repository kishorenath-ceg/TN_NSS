import fs from 'node:fs'
import path from 'node:path'
import PDFDocument from 'pdfkit'
import { config } from '../config.js'
import type {
  IActivityReport,
  ISiteConfig,
  ISpecialCamp,
  IUnit,
  IVolunteer,
} from '../models/schemas.js'

const COLOR = {
  forest: '#1e3a2b',
  terracotta: '#a8441a',
  saffron: '#e8933a',
  navy: '#12254c',
  leafGreen: '#1e6b34',
  cream: '#faf6eb',
  muted: '#475569',
  border: '#cbd5e1',
}

function resolveOptionalAsset(filename: string): string | null {
  const full = path.join(config.assetsDir, filename)
  return fs.existsSync(full) ? full : null
}

function resolveUploadFile(fileUrl?: string): string | null {
  if (!fileUrl) return null
  if (fileUrl.startsWith('/uploads/')) {
    const p = path.join(config.uploadsDir, fileUrl.replace('/uploads/', ''))
    return fs.existsSync(p) ? p : null
  }
  return null
}

function drawCertificatePage(
  doc: PDFKit.PDFDocument,
  volunteer: IVolunteer,
  unit: IUnit,
  siteCfg: ISiteConfig | null,
) {
  const pageW = doc.page.width
  const pageH = doc.page.height

  const certBg = resolveOptionalAsset('certificate-template.jpeg')

  if (certBg) {
    // Draw the exact official Anna University / Govt of India certificate template
    doc.image(certBg, 0, 0, { width: pageW, height: pageH })

    // Cleanly mask ONLY the blank dotted body lines (49.2% to 78.8% height, inside side borders)
    doc.rect(42, pageH * 0.492, pageW - 84, pageH * 0.296).fill('#ffffff')

    // Mask tiny preprinted "SL.NO." under NSS emblem and render larger, crisp, baseline-aligned SL.NO. + number
    const certNumber = volunteer.certificateSlNo || '202600001'
    doc.rect(68, 112, 46, 16).fill('#ffffff')
    doc
      .font('Helvetica-Bold')
      .fontSize(11.5)
      .fillColor('#334155')
      .text('SL.NO.', 48, 117.2, { lineBreak: false })
    doc
      .font('Helvetica-Bold')
      .fontSize(15.5)
      .fillColor('#1b2a5b')
      .text(certNumber, 93, 113.6, { lineBreak: false })

    // Print clean formatted certificate text matching the exact official wording
    const serviceFrom = volunteer.serviceFrom || '01-07-2024'
    const serviceTo = volunteer.serviceTo || '31-03-2026'
    const campFrom = volunteer.campFrom || '06-01-2026'
    const campTo = volunteer.campTo || '12-01-2026'
    const classText = `${volunteer.yearOfStudy} ${volunteer.branch}`.trim() || 'B.E.'
    const cleanCollege = unit.collegeName.replace(/\s+college$/i, '')

    const bodyLeft = 50
    const bodyWidth = pageW - 100

    doc
      .font('Times-Italic')
      .fontSize(18)
      .fillColor('#1b2a5b')
      .text('Mr/Ms. ', bodyLeft, pageH * 0.515, { width: bodyWidth, continued: true, lineGap: 14 })
      .font('Times-BoldItalic')
      .text(`${volunteer.name} (${volunteer.registerNumber})`, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  student of class  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(classText, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  of  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(`${cleanCollege} (Unit ${unit.unitCode})`, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  college has rendered social service from  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(serviceFrom, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  to  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(serviceTo, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  as NSS volunteer and attended NSS special camp from  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(campFrom, { continued: true, underline: true })
      .font('Times-Italic')
      .text('  to  ', { continued: true, underline: false })
      .font('Times-BoldItalic')
      .text(`${campTo}.`, { underline: true })

    // Print issue date neatly above "Date" signature slot + optional digital signatures
    const issueDate = volunteer.certificateIssuedAt
      ? volunteer.certificateIssuedAt.slice(0, 10)
      : new Date().toISOString().slice(0, 10)

    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#1b2a5b')
      .text(issueDate, 34, pageH * 0.872, { width: 80, align: 'center' })

    const coordSigImg = resolveUploadFile(siteCfg?.certificateSignatures?.coordinatorSignatureUrl)
    const rdSigImg = resolveUploadFile(siteCfg?.certificateSignatures?.regionalDirectorSignatureUrl)
    if (coordSigImg) {
      try {
        doc.image(coordSigImg, pageW * 0.34, pageH * 0.825, { fit: [84, 34] })
      } catch {
        /* ignore */
      }
    }
    if (rdSigImg) {
      try {
        doc.image(rdSigImg, pageW * 0.61, pageH * 0.825, { fit: [84, 34] })
      } catch {
        /* ignore */
      }
    }
    return
  }

  // Fallback vector render only if asset missing
  doc.rect(14, 14, pageW - 28, pageH - 28).lineWidth(14).stroke(COLOR.leafGreen)
  doc.font('Times-Bold').fontSize(20).fillColor(COLOR.navy).text(volunteer.name, 60, 220)
}

export function buildVolunteerCertificatePdf(
  volunteers: IVolunteer[],
  unit: IUnit,
  siteCfg: ISiteConfig | null,
): PDFKit.PDFDocument {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margin: 0,
    info: {
      Title: `NSS Certificate - ${unit.unitCode}`,
      Author: 'Anna University NSS Cell',
    },
  })

  volunteers.forEach((vol, idx) => {
    if (idx > 0) doc.addPage({ size: 'A4', layout: 'landscape', margin: 0 })
    drawCertificatePage(doc, vol, unit, siteCfg)
  })
  doc.end()
  return doc
}

export function buildConsolidatedActivityReportPdf(params: {
  activities: IActivityReport[]
  queryText?: string
  region?: string
  category?: string
}): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: 'A4', margin: 40 })
  const pageW = doc.page.width

  // Header Banner
  doc.rect(0, 0, pageW, 92).fill(COLOR.forest)
  doc
    .font('Helvetica-Bold')
    .fontSize(17)
    .fillColor('#ffffff')
    .text('ANNA UNIVERSITY · TAMIL NADU NSS CELL', 40, 24)
    .fontSize(11.5)
    .fillColor(COLOR.saffron)
    .text('CONSOLIDATED STATE-WIDE ACTIVITY & EVENT REPORT', 40, 48)
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#e2e8f0')
    .text(
      `Filter: ${params.queryText || 'All Events'} · Region: ${params.region || 'ALL'} · Category: ${params.category || 'ALL'} · Generated: ${new Date().toLocaleDateString('en-IN')}`,
      40,
      68,
    )

  // Summary Metrics
  const uniqueColleges = new Set(params.activities.map((a) => a.collegeName)).size
  const totalParticipants = params.activities.reduce((s, a) => s + (a.participantsCount || 0), 0)
  const totalBeneficiaries = params.activities.reduce((s, a) => s + (a.beneficiariesCount || 0), 0)
  const totalBlood = params.activities.reduce((s, a) => s + (a.bloodUnitsCollected || 0), 0)
  const totalSaplings = params.activities.reduce((s, a) => s + (a.saplingsPlanted || 0), 0)

  const cards = [
    { label: 'Events Found', val: String(params.activities.length) },
    { label: 'Colleges', val: String(uniqueColleges) },
    { label: 'Participants', val: String(totalParticipants) },
    { label: 'Beneficiaries', val: String(totalBeneficiaries) },
    { label: totalBlood > 0 ? 'Blood Units' : 'Saplings', val: String(totalBlood > 0 ? totalBlood : totalSaplings) },
  ]

  let y = 110
  const cardW = (pageW - 80 - 32) / 5
  cards.forEach((c, idx) => {
    const cx = 40 + idx * (cardW + 8)
    doc.roundedRect(cx, y, cardW, 52, 6).fillAndStroke('#f5f0e1', '#d6cbb0')
    doc
      .font('Helvetica-Bold')
      .fontSize(15)
      .fillColor(COLOR.terracotta)
      .text(c.val, cx + 6, y + 10, { width: cardW - 12, align: 'center' })
      .font('Helvetica')
      .fontSize(8)
      .fillColor(COLOR.forest)
      .text(c.label.toUpperCase(), cx + 6, y + 32, { width: cardW - 12, align: 'center' })
  })

  y += 72
  const drawTableHeader = (topY: number) => {
    doc.rect(40, topY, pageW - 80, 26).fill(COLOR.forest)
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor('#ffffff')
      .text('S.No', 46, topY + 8, { width: 26 })
      .text('College & Unit Code', 74, topY + 8, { width: 168 })
      .text('Region / District', 246, topY + 8, { width: 82 })
      .text('Event & Date', 332, topY + 8, { width: 108 })
      .text('Participants', 442, topY + 8, { width: 52, align: 'right' })
      .text('Output', 498, topY + 8, { width: 54, align: 'right' })
  }

  drawTableHeader(y)
  y += 28

  params.activities.forEach((act, idx) => {
    if (y > doc.page.height - 80) {
      doc.addPage({ size: 'A4', margin: 40 })
      y = 44
      drawTableHeader(y)
      y += 28
    }

    const rowBg = idx % 2 === 0 ? '#ffffff' : '#faf6eb'
    doc.rect(40, y, pageW - 80, 46).fillAndStroke(rowBg, '#e2e8f0')

    const metricStr =
      act.bloodUnitsCollected > 0
        ? `${act.bloodUnitsCollected} Units`
        : act.saplingsPlanted > 0
          ? `${act.saplingsPlanted} Trees`
          : act.status.toUpperCase()

    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(COLOR.forest)
      .text(String(idx + 1), 46, y + 8, { width: 26 })
      .text(act.collegeName.slice(0, 42), 74, y + 6, { width: 168 })
      .font('Helvetica')
      .fontSize(7.5)
      .fillColor(COLOR.muted)
      .text(`Unit: ${act.unitCode} · ${act.category}`, 74, y + 29, { width: 168 })
      .fillColor('#1e293b')
      .text(`${act.region}\n${act.district}`, 246, y + 8, { width: 82 })
      .text(`${act.title.slice(0, 30)}\n${act.eventDate}`, 332, y + 8, { width: 108 })
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(COLOR.terracotta)
      .text(String(act.participantsCount), 442, y + 16, { width: 52, align: 'right' })
      .font('Helvetica-Bold')
      .fontSize(8)
      .fillColor(act.status === 'verified' ? COLOR.leafGreen : COLOR.muted)
      .text(metricStr, 498, y + 16, { width: 54, align: 'right' })

    y += 46
  })

  doc
    .moveDown(2)
    .font('Helvetica-Oblique')
    .fontSize(8.5)
    .fillColor(COLOR.muted)
    .text(
      'Generated electronically by Anna University State NSS Cell Management Portal.',
      40,
      Math.min(y + 20, doc.page.height - 46),
    )

  doc.end()
  return doc
}

export function buildUnitDossierPdf(params: {
  unit: IUnit
  volunteers: IVolunteer[]
  camps: ISpecialCamp[]
  activities: IActivityReport[]
}): PDFKit.PDFDocument {
  const { unit, volunteers, camps, activities } = params
  const doc = new PDFDocument({ size: 'A4', margin: 40 })
  const pageW = doc.page.width

  doc.rect(0, 0, pageW, 88).fill(COLOR.forest)
  doc
    .font('Helvetica-Bold')
    .fontSize(15.5)
    .fillColor('#ffffff')
    .text('ANNA UNIVERSITY NSS CELL — UNIT RECORD DOSSIER', 40, 22)
    .fontSize(11)
    .fillColor(COLOR.saffron)
    .text(`${unit.displayUnitName} · Unit Code: ${unit.unitCode}`, 40, 45)
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#e2e8f0')
    .text(
      `Region: ${unit.region} · District: ${unit.district} · TNEA: ${unit.tneaCode} · Status: ${unit.verificationStatus.toUpperCase()}`,
      40,
      64,
    )

  let y = 104
  const infoPairs: Array<[string, string]> = [
    ['Institution', unit.collegeName],
    ['Address', unit.address],
    ['Programme Officer', `${unit.poName} (${unit.poTrained}) · ${unit.poEmail} · ${unit.poPhone}`],
    ['Principal / Dean', unit.principalName],
    ['PFMS & Bank (Masked)', `PFMS: ${unit.pfmsCode || 'N/A'} · IFSC: ${unit.ifscCode || 'N/A'} · A/C: ${unit.zbsaAccount || 'N/A'}`],
    ['Adopted Village', unit.adoptedVillage || 'Not specified'],
  ]

  doc.roundedRect(40, y, pageW - 80, infoPairs.length * 19 + 14, 6).fillAndStroke('#faf6eb', '#d6cbb0')
  infoPairs.forEach(([k, v], i) => {
    const ry = y + 10 + i * 19
    doc
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .fillColor(COLOR.forest)
      .text(`${k}:`, 52, ry, { width: 115 })
      .font('Helvetica')
      .fillColor('#1e293b')
      .text(v.slice(0, 82), 170, ry, { width: pageW - 220 })
  })

  y += infoPairs.length * 19 + 28
  const es = unit.enrollmentSummary
  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(COLOR.terracotta)
    .text('1. Enrollment & Special Camp Summary', 40, y)
  y += 18
  doc
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#1e293b')
    .text(
      `Total Enrolled: ${unit.enrolledTotal} (OC: ${es.maleOC}M / ${es.femaleOC}F · SC: ${es.maleSC}M / ${es.femaleSC}F · ST: ${es.maleST}M / ${es.femaleST}F) · Grant Received: Rs. ${unit.grantReceived}`,
      40,
      y,
      { width: pageW - 80 },
    )
  y += 22

  if (camps.length > 0) {
    const camp = camps[0]
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor(COLOR.forest)
      .text(
        `Special Camp (${camp.academicYear}): ${camp.adoptedVillage} (${camp.startDate} to ${camp.endDate}) — Strength: ${camp.plannedCampers} — Status: ${camp.status.toUpperCase()}`,
        40,
        y,
        { width: pageW - 80 },
      )
    y += 22
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(COLOR.terracotta)
    .text(`2. Activities & Event Reports (${activities.length})`, 40, y)
  y += 18

  if (activities.length === 0) {
    doc.font('Helvetica').fontSize(9).fillColor(COLOR.muted).text('No activity reports recorded yet.', 40, y)
    y += 18
  } else {
    activities.slice(0, 12).forEach((act, idx) => {
      if (y > doc.page.height - 90) {
        doc.addPage({ size: 'A4', margin: 40 })
        y = 44
      }
      doc
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .fillColor('#0f172a')
        .text(`${idx + 1}. [${act.category}] ${act.title} (${act.eventDate})`, 44, y)
        .font('Helvetica')
        .fontSize(8)
        .fillColor(COLOR.muted)
        .text(
          `   Participants: ${act.participantsCount} · Beneficiaries: ${act.beneficiariesCount} · Status: ${act.status.toUpperCase()}`,
          44,
          y + 11,
        )
      y += 26
    })
  }

  y += 8
  if (y > doc.page.height - 120) {
    doc.addPage({ size: 'A4', margin: 40 })
    y = 44
  }

  doc
    .font('Helvetica-Bold')
    .fontSize(11)
    .fillColor(COLOR.terracotta)
    .text(`3. Registered Volunteers Roster (${volunteers.length})`, 40, y)
  y += 18

  volunteers.slice(0, 40).forEach((v, idx) => {
    if (y > doc.page.height - 50) {
      doc.addPage({ size: 'A4', margin: 40 })
      y = 44
    }
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#1e293b')
      .text(
        `${idx + 1}. ${v.name} | Reg: ${v.registerNumber} | ${v.yearOfStudy} ${v.branch} | ${v.gender}/${v.community} | Blood: ${v.bloodGroup} | Camp: ${v.attendedSpecialCamp ? 'Yes' : 'No'} | ${v.verificationStatus.toUpperCase()}`,
        44,
        y,
        { width: pageW - 88 },
      )
    y += 14
  })

  doc.end()
  return doc
}

export function buildSingleActivityPdf(act: IActivityReport, unit: IUnit | null): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: 'A4', margin: 44 })
  const pageW = doc.page.width

  doc.rect(0, 0, pageW, 86).fill(COLOR.forest)
  doc
    .font('Helvetica-Bold')
    .fontSize(15)
    .fillColor('#ffffff')
    .text('ANNA UNIVERSITY NSS CELL — EVENT COMPLETION REPORT', 44, 22)
    .fontSize(10.5)
    .fillColor(COLOR.saffron)
    .text(`${act.collegeName} (Unit Code: ${act.unitCode})`, 44, 46)
    .font('Helvetica')
    .fontSize(9)
    .fillColor('#e2e8f0')
    .text(`Region: ${act.region} · District: ${act.district} · Verification: ${act.status.toUpperCase()}`, 44, 64)

  let y = 108
  doc.font('Helvetica-Bold').fontSize(16).fillColor(COLOR.navy).text(act.title, 44, y)
  y += 28

  const meta = [
    ['Category', act.category],
    ['Event Date', act.eventDate],
    ['Venue / Location', act.location || unit?.address || act.district],
    ['Volunteers Participated', String(act.participantsCount)],
    ['Community Beneficiaries', String(act.beneficiariesCount)],
    ['Blood Units / Saplings', `${act.bloodUnitsCollected} blood units · ${act.saplingsPlanted} saplings`],
    ['Programme Officer', unit?.poName || 'NSS Programme Officer'],
  ]

  meta.forEach(([k, v]) => {
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor(COLOR.forest)
      .text(`${k}:`, 44, y, { width: 150 })
      .font('Helvetica')
      .fillColor('#1e293b')
      .text(v, 200, y, { width: pageW - 244 })
    y += 20
  })

  y += 12
  doc.font('Helvetica-Bold').fontSize(11).fillColor(COLOR.terracotta).text('Activity Description & Highlights', 44, y)
  y += 18
  doc.font('Helvetica').fontSize(10).fillColor('#1e293b').text(act.description || 'Submitted online.', 44, y, {
    width: pageW - 88,
    lineGap: 4,
  })

  if (act.highlights) {
    doc.moveDown(1).font('Helvetica-Bold').fontSize(10).fillColor(COLOR.forest).text(`Key Outcome: ${act.highlights}`)
  }

  doc.moveDown(4)
  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor(COLOR.navy)
    .text('Signature of NSS Programme Officer', 44, doc.y, { continued: true })
    .text('Verified by State NSS Coordinator', { align: 'right' })

  doc.end()
  return doc
}

export interface CampAttendancePdfRow {
  unitCode: string
  collegeName: string
  region: string
  district: string
  campPlace: string
  campDates: string
  volunteer: IVolunteer
}

export function buildCampAttendanceListPdf(params: {
  title: string
  subtitle: string
  rows: CampAttendancePdfRow[]
}): PDFKit.PDFDocument {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 30 })
  const pageW = doc.page.width

  const drawHeader = () => {
    doc.rect(0, 0, pageW, 74).fill('#0f294a')
    doc
      .font('Helvetica-Bold')
      .fontSize(14)
      .fillColor('#ffffff')
      .text('ANNA UNIVERSITY STATE NSS CELL — SPECIAL CAMP ATTENDED STUDENTS LIST', 30, 18)
      .fontSize(10.5)
      .fillColor('#fde68a')
      .text(params.title, 30, 38)
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#cbd5e1')
      .text(params.subtitle, 30, 54)
  }

  drawHeader()

  const regCount = params.rows.filter((r) => r.volunteer.campQuota !== 'extra').length
  const extraCount = params.rows.filter((r) => r.volunteer.campQuota === 'extra').length

  doc
    .font('Helvetica-Bold')
    .fontSize(9.5)
    .fillColor('#0f294a')
    .text(
      `Total Camp Attended Students: ${params.rows.length}   |   Regular (50 Cap): ${regCount}   |   Extra (>50 Quota): ${extraCount}   |   Generated: ${new Date().toISOString().slice(0, 10)}`,
      30,
      86,
    )

  const cols = [
    { label: 'S.No', x: 30, w: 30 },
    { label: 'Unit / College', x: 60, w: 168 },
    { label: 'Student Name & Reg No', x: 230, w: 155 },
    { label: 'Class & UMIS', x: 387, w: 108 },
    { label: 'Gender / Blood', x: 497, w: 72 },
    { label: 'Camp Place & Dates', x: 571, w: 112 },
    { label: 'Quota & Extra Permission', x: 685, w: 80 },
    { label: 'SL.NO.', x: 767, w: 50 },
  ]

  let y = 108
  const drawTableHead = () => {
    doc.rect(30, y, pageW - 60, 22).fill('#8b1e24')
    doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#ffffff')
    cols.forEach((c) => doc.text(c.label, c.x + 2, y + 7, { width: c.w - 4 }))
    y += 24
  }

  drawTableHead()

  params.rows.forEach((row, idx) => {
    if (y > doc.page.height - 46) {
      doc.addPage({ size: 'A4', layout: 'landscape', margin: 30 })
      drawHeader()
      y = 92
      drawTableHead()
    }
    if (idx % 2 === 1) {
      doc.rect(30, y - 2, pageW - 60, 24).fill('#f8fafc')
    }
    const v = row.volunteer
    const quotaText =
      v.campQuota === 'extra'
        ? `EXTRA (${(v.extraCertPermission || 'not_requested').replace('_', ' ').toUpperCase()})`
        : 'Regular (50)'

    doc.font('Helvetica').fontSize(7.5).fillColor('#0f172a')
    doc.text(String(idx + 1), cols[0].x + 2, y + 2, { width: cols[0].w - 4 })
    doc.text(`${row.unitCode} · ${row.collegeName}`, cols[1].x + 2, y + 1, {
      width: cols[1].w - 4,
      height: 22,
    })
    doc.font('Helvetica-Bold').text(`${v.name}`, cols[2].x + 2, y + 1, { width: cols[2].w - 4 })
    doc.font('Helvetica').text(`${v.registerNumber}`, cols[2].x + 2, y + 11, {
      width: cols[2].w - 4,
    })
    doc.text(`${v.yearOfStudy} ${v.branch} / ${v.umisNumber || '-'}`, cols[3].x + 2, y + 1, {
      width: cols[3].w - 4,
      height: 22,
    })
    doc.text(`${v.gender} · ${v.bloodGroup}`, cols[4].x + 2, y + 4, { width: cols[4].w - 4 })
    doc.text(`${row.campPlace || '-'} (${row.campDates || '-'})`, cols[5].x + 2, y + 1, {
      width: cols[5].w - 4,
      height: 22,
    })
    doc
      .font('Helvetica-Bold')
      .fillColor(v.campQuota === 'extra' ? '#9b1c1c' : '#0f294a')
      .text(quotaText, cols[6].x + 2, y + 2, { width: cols[6].w - 4, height: 22 })
    doc
      .font('Helvetica-Bold')
      .fillColor('#0f172a')
      .text(v.certificateSlNo || '-', cols[7].x + 2, y + 4, { width: cols[7].w - 4 })

    y += 24
  })

  doc.end()
  return doc
}
