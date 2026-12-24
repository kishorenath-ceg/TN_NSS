import { Router } from 'express'
import XLSX from 'xlsx'
import { db } from '../db/repository.js'

export const publicRouter = Router()

publicRouter.get('/site-config', async (_req, res) => {
  const cfg = await db.getSiteConfig()
  res.json(cfg)
})

publicRouter.get('/news', async (_req, res) => {
  const items = await db.listNews(true)
  res.json(items)
})

publicRouter.get('/stats', async (_req, res) => {
  const { items: allUnits } = await db.findUnits({})
  const activities = await db.listActivities({ status: 'verified' })
  const camps = await db.listCamps({ status: 'verified' })

  const colleges = new Set(allUnits.map((u) => u.collegeName))
  const districts = new Set(allUnits.map((u) => u.district))
  const regionMap = new Map<
    string,
    { region: string; units: number; colleges: Set<string>; verifiedUnits: number; districts: Set<string> }
  >()

  for (const u of allUnits) {
    if (!regionMap.has(u.region)) {
      regionMap.set(u.region, {
        region: u.region,
        units: 0,
        colleges: new Set(),
        verifiedUnits: 0,
        districts: new Set(),
      })
    }
    const r = regionMap.get(u.region)!
    r.units += 1
    r.colleges.add(u.collegeName)
    r.districts.add(u.district)
    if (u.verificationStatus === 'verified') r.verifiedUnits += 1
  }

  const regions = Array.from(regionMap.values()).map((r) => ({
    region: r.region,
    units: r.units,
    colleges: r.colleges.size,
    verifiedUnits: r.verifiedUnits,
    districts: Array.from(r.districts).sort(),
  }))

  const totalVolunteers = allUnits.reduce((s, u) => s + (u.enrolledTotal || 0), 0)
  const totalBloodUnits = activities.reduce((s, a) => s + (a.bloodUnitsCollected || 0), 0)
  const totalSaplings = activities.reduce((s, a) => s + (a.saplingsPlanted || 0), 0)

  res.json({
    totalUnits: allUnits.length,
    totalColleges: colleges.size,
    totalDistricts: districts.size,
    totalVolunteers,
    verifiedActivitiesCount: activities.length,
    verifiedCampsCount: camps.length,
    totalBloodUnits,
    totalSaplings,
    regions,
  })
})

publicRouter.get('/units', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const district = typeof req.query.district === 'string' ? req.query.district : undefined
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const page = Number(req.query.page || 1)
  const limit = Math.min(100, Number(req.query.limit || 24))

  const { items, total } = await db.findUnits({
    region,
    district,
    search,
    sortBy: 'unitCode',
    sortOrder: 'asc',
    page,
    limit,
  })

  // Sanitize sensitive bank/PFMS/phone details from public API
  const publicItems = items.map((u) => ({
    unitCode: u.unitCode,
    unitNumber: u.unitNumber,
    totalUnitsInCollege: u.totalUnitsInCollege,
    collegeName: u.collegeName,
    displayUnitName: u.displayUnitName,
    tneaCode: u.tneaCode,
    region: u.region,
    district: u.district,
    poName: u.poName,
    poTrained: u.poTrained,
    adoptedVillage: u.adoptedVillage,
    enrolledTotal: u.enrolledTotal,
    verificationStatus: u.verificationStatus,
  }))

  res.json({ items: publicItems, total, page, limit })
})

publicRouter.get('/activities', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const category = typeof req.query.category === 'string' ? req.query.category : undefined
  const search = typeof req.query.search === 'string' ? req.query.search : undefined
  const featuredOnly = req.query.featured === 'true'

  const items = await db.listActivities({
    region,
    category,
    search,
    status: 'verified',
    featuredOnly,
    sortBy: 'eventDate',
    sortOrder: 'desc',
  })
  res.json(items)
})

publicRouter.get('/camps', async (req, res) => {
  const region = typeof req.query.region === 'string' ? req.query.region : undefined
  const items = await db.listCamps({
    region,
    status: 'verified',
  })
  res.json(items)
})

// GET /api/public/campuses - 4 Main Anna University Campus Branches (CEG, MIT, SAP, ACET)
publicRouter.get('/campuses', async (_req, res) => {
  const { items: allUnits } = await db.findUnits({ region: 'Chennai' })
  const bySlug = [
    {
      slug: 'ceg',
      shortName: 'CEG',
      fullName: 'College of Engineering, Guindy (CEG)',
      tamilName: 'பொறியியல் கல்லூரி, கிண்டி',
      location: 'Guindy, Chennai – 600 025',
      tagline: '12 Active NSS Units · Flagship Vidhaigal & Blood Donation Drives',
      accent: '#a8441a',
      externalProjectUrl: 'http://localhost:5174',
      units: allUnits.filter((u) => u.collegeName.toLowerCase().includes('guindy')),
    },
    {
      slug: 'mit',
      shortName: 'MIT',
      fullName: 'Madras Institute of Technology (MIT)',
      tamilName: 'மெட்ராஸ் தொழில்நுட்பக் கழகம், குரோம்பேட்டை',
      location: 'Chromepet, Chengalpattu – 600 044',
      tagline: '7 Active NSS Units · Disaster Management & Rural Tech Outreach',
      accent: '#1e3a2b',
      units: allUnits.filter((u) => u.collegeName.toLowerCase().includes('mit campus')),
    },
    {
      slug: 'sap',
      shortName: 'SAP',
      fullName: 'School of Architecture & Planning (SAP)',
      tamilName: 'கட்டிடக்கலை மற்றும் திட்டமிடல் பள்ளி',
      location: 'Sardar Patel Road, Guindy, Chennai – 600 025',
      tagline: 'Village Spatial Planning, Heritage Conservation & Eco-Design',
      accent: '#0f5c54',
      units: allUnits.filter((u) =>
        u.collegeName.toLowerCase().includes('school of architecture'),
      ),
    },
    {
      slug: 'acet',
      shortName: 'ACET',
      fullName: 'Alagappa College of Technology (ACTech / ACET)',
      tamilName: 'அழகப்பா தொழில்நுட்பக் கல்லூரி',
      location: 'Guindy Campus, Anna University, Chennai – 600 025',
      tagline: '3 Active NSS Units · Clean Water, Green Chemistry & Literacy Drives',
      accent: '#9c5a12',
      units: allUnits.filter((u) =>
        u.collegeName.toLowerCase().includes('alagappa college of technology'),
      ),
    },
  ]
  res.json(bySlug)
})

// GET /api/public/sample-volunteers-excel.xlsx - Clean sample Excel matching official columns
publicRouter.get('/sample-volunteers-excel.xlsx', (_req, res) => {
  const rows = [
    ['S.No', 'Name of the Student', 'Register number', 'Year of study', 'Branch of Study', 'Date of Birth', 'UMIS NUMBER', 'Male', 'Female', 'SC', 'ST', 'OBC', 'Minority Yes/NO', 'Blood group', 'Adhaar Card No.'],
    [1, 'Karthik Raja S', '2024105001', '2nd Year', 'B.E. CSE', '2006-04-14', 'UMIS2026001', 'Yes', '', '', '', 'Yes', 'No', 'O+', 'XXXX-XXXX-4521'],
    [2, 'Meenakshi Sundaram V', '2024105002', '2nd Year', 'B.E. ECE', '2006-07-22', 'UMIS2026002', '', 'Yes', 'Yes', '', '', 'No', 'A+', 'XXXX-XXXX-8810'],
    [3, 'Nithish Kumar R', '2024105003', '3rd Year', 'B.E. MECH', '2005-11-05', 'UMIS2026003', 'Yes', '', '', '', '', 'No', 'B+', 'XXXX-XXXX-1934'],
  ]
  const ws = XLSX.utils.aoa_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'Volunteers')
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  res.setHeader('Content-Disposition', 'attachment; filename="NSS-Sample-Volunteers-Template.xlsx"')
  res.send(buf)
})
