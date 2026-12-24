import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import mongoose from 'mongoose'
import { config } from '../config.js'
import {
  ActivityReportModel,
  DocumentSubmissionModel,
  IActivityReport,
  IDocumentSubmission,
  INewsItem,
  ISiteConfig,
  ISpecialCamp,
  IUnit,
  IUser,
  IVerificationMessage,
  IVolunteer,
  NewsItemModel,
  SiteConfigModel,
  SpecialCampModel,
  UnitModel,
  UserModel,
  VerificationMessageModel,
  VolunteerModel,
} from '../models/schemas.js'

interface LocalDbData {
  users: IUser[]
  units: IUnit[]
  volunteers: IVolunteer[]
  camps: ISpecialCamp[]
  activities: IActivityReport[]
  documents: IDocumentSubmission[]
  news: INewsItem[]
  messages: IVerificationMessage[]
  siteConfig: ISiteConfig | null
}

const LOCAL_DB_PATH = path.join(config.dataDir, 'local-db.json')

let usingMongo = false
let localData: LocalDbData = {
  users: [],
  units: [],
  volunteers: [],
  camps: [],
  activities: [],
  documents: [],
  news: [],
  messages: [],
  siteConfig: null,
}

function newId(): string {
  return crypto.randomBytes(12).toString('hex')
}

function nowIso(): string {
  return new Date().toISOString()
}

function loadLocalDb() {
  fs.mkdirSync(config.dataDir, { recursive: true })
  if (fs.existsSync(LOCAL_DB_PATH)) {
    const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Partial<LocalDbData>
    localData = {
      users: parsed.users ?? [],
      units: parsed.units ?? [],
      volunteers: parsed.volunteers ?? [],
      camps: parsed.camps ?? [],
      activities: parsed.activities ?? [],
      documents: parsed.documents ?? [],
      news: parsed.news ?? [],
      messages: parsed.messages ?? [],
      siteConfig: parsed.siteConfig ?? null,
    }
  }
}

function saveLocalDb() {
  fs.mkdirSync(config.dataDir, { recursive: true })
  const tmpPath = `${LOCAL_DB_PATH}.tmp`
  fs.writeFileSync(tmpPath, JSON.stringify(localData, null, 2), 'utf-8')
  fs.renameSync(tmpPath, LOCAL_DB_PATH)
}

export async function initDatabase(): Promise<'mongodb' | 'local'> {
  if (!config.useLocalStore && config.mongoUri) {
    try {
      await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 })
      usingMongo = true
      return 'mongodb'
    } catch (err) {
      console.warn(
        '[DB] MongoDB unreachable, falling back to local JSON store:',
        err instanceof Error ? err.message : String(err),
      )
    }
  }
  usingMongo = false
  loadLocalDb()
  return 'local'
}

export function isMongoConnected(): boolean {
  return usingMongo
}

export function resetLocalDbForSeed() {
  if (!usingMongo) {
    localData = {
      users: [],
      units: [],
      volunteers: [],
      camps: [],
      activities: [],
      documents: [],
      news: [],
      messages: [],
      siteConfig: null,
    }
    saveLocalDb()
  }
}

function toPlain<T>(doc: unknown): T {
  if (!doc) return doc as T
  const obj = typeof (doc as { toObject?: () => unknown }).toObject === 'function'
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>)
  return {
    ...obj,
    _id: String(obj._id),
  } as T
}

function matchesSearch(fields: Array<string | number | undefined | null>, q?: string): boolean {
  if (!q) return true
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  const tokens = needle.split(/\s+/).filter(Boolean)
  const hay = fields
    .map((f) => String(f ?? '').toLowerCase())
    .join(' ')
  return tokens.every((tok) => hay.includes(tok))
}

export const db = {
  // ---------- USERS ----------
  async findUserByEmailOrUnit(identifier: string): Promise<IUser | null> {
    const clean = identifier.trim().toLowerCase()
    if (usingMongo) {
      const doc = await UserModel.findOne({
        $or: [{ email: clean }, { unitCode: identifier.trim() }],
      }).lean()
      return doc ? toPlain<IUser>(doc) : null
    }
    return (
      localData.users.find(
        (u) =>
          u.email.toLowerCase() === clean ||
          (u.unitCode && u.unitCode.toLowerCase() === clean),
      ) ?? null
    )
  },

  async findUserById(id: string): Promise<IUser | null> {
    if (usingMongo) {
      const doc = await UserModel.findById(id).lean()
      return doc ? toPlain<IUser>(doc) : null
    }
    return localData.users.find((u) => u._id === id) ?? null
  },

  async insertUsers(users: Array<Omit<IUser, '_id' | 'createdAt'>>): Promise<void> {
    if (usingMongo) {
      await UserModel.deleteMany({})
      await UserModel.insertMany(users)
      return
    }
    const ts = nowIso()
    localData.users = users.map((u) => ({ ...u, _id: newId(), createdAt: ts }))
    saveLocalDb()
  },

  async countUsers(): Promise<number> {
    if (usingMongo) return UserModel.countDocuments()
    return localData.users.length
  },

  // ---------- UNITS ----------
  async insertUnits(units: Array<Omit<IUnit, '_id' | 'updatedAt'>>): Promise<void> {
    if (usingMongo) {
      await UnitModel.deleteMany({})
      await UnitModel.insertMany(units)
      return
    }
    const ts = nowIso()
    localData.units = units.map((u) => ({ ...u, _id: newId(), updatedAt: ts }))
    saveLocalDb()
  },

  async countUnits(): Promise<number> {
    if (usingMongo) return UnitModel.countDocuments()
    return localData.units.length
  },

  async findUnits(params: {
    region?: string
    district?: string
    status?: string
    search?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
    page?: number
    limit?: number
  }): Promise<{ items: IUnit[]; total: number }> {
    const sortDir = params.sortOrder === 'desc' ? -1 : 1
    const sortField = params.sortBy || 'unitCode'

    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.region && params.region !== 'ALL') filter.region = params.region
      if (params.district && params.district !== 'ALL') filter.district = params.district
      if (params.status && params.status !== 'ALL') filter.verificationStatus = params.status
      if (params.search?.trim()) {
        const rx = new RegExp(params.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
        filter.$or = [
          { unitCode: rx },
          { collegeName: rx },
          { district: rx },
          { region: rx },
          { poName: rx },
          { tneaCode: rx },
          { adoptedVillage: rx },
        ]
      }
      const total = await UnitModel.countDocuments(filter)
      const query = UnitModel.find(filter).sort({ [sortField]: sortDir })
      if (params.limit && params.limit > 0) {
        const page = Math.max(1, params.page || 1)
        query.skip((page - 1) * params.limit).limit(params.limit)
      }
      const docs = await query.lean()
      return { items: docs.map((d) => toPlain<IUnit>(d)), total }
    }

    let items = localData.units.filter((u) => {
      if (params.region && params.region !== 'ALL' && u.region !== params.region) return false
      if (params.district && params.district !== 'ALL' && u.district !== params.district) return false
      if (params.status && params.status !== 'ALL' && u.verificationStatus !== params.status) return false
      return matchesSearch(
        [u.unitCode, u.collegeName, u.displayUnitName, u.district, u.region, u.poName, u.tneaCode, u.adoptedVillage, u.pfmsCode],
        params.search,
      )
    })

    items = [...items].sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortField] ?? ''
      const bv = (b as unknown as Record<string, unknown>)[sortField] ?? ''
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir
      return String(av).localeCompare(String(bv)) * sortDir
    })

    const total = items.length
    if (params.limit && params.limit > 0) {
      const page = Math.max(1, params.page || 1)
      const start = (page - 1) * params.limit
      items = items.slice(start, start + params.limit)
    }
    return { items, total }
  },

  async findUnitByCode(unitCode: string): Promise<IUnit | null> {
    if (usingMongo) {
      const doc = await UnitModel.findOne({ unitCode }).lean()
      return doc ? toPlain<IUnit>(doc) : null
    }
    return localData.units.find((u) => u.unitCode === unitCode) ?? null
  },

  async updateUnit(unitCode: string, patch: Partial<IUnit>): Promise<IUnit | null> {
    if (usingMongo) {
      const doc = await UnitModel.findOneAndUpdate(
        { unitCode },
        { $set: patch },
        { new: true },
      ).lean()
      return doc ? toPlain<IUnit>(doc) : null
    }
    const idx = localData.units.findIndex((u) => u.unitCode === unitCode)
    if (idx === -1) return null
    localData.units[idx] = { ...localData.units[idx], ...patch, updatedAt: nowIso() }
    saveLocalDb()
    return localData.units[idx]
  },

  // ---------- VOLUNTEERS ----------
  async insertVolunteers(rows: Array<Omit<IVolunteer, '_id' | 'createdAt'>>): Promise<IVolunteer[]> {
    if (usingMongo) {
      const docs = await VolunteerModel.insertMany(rows)
      return docs.map((d) => toPlain<IVolunteer>(d))
    }
    const ts = nowIso()
    const created = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts }))
    localData.volunteers.push(...created)
    saveLocalDb()
    return created
  },

  async replaceUnitVolunteers(
    unitCode: string,
    rows: Array<Omit<IVolunteer, '_id' | 'createdAt'>>,
  ): Promise<IVolunteer[]> {
    if (usingMongo) {
      await VolunteerModel.deleteMany({ unitCode })
      const docs = await VolunteerModel.insertMany(rows)
      return docs.map((d) => toPlain<IVolunteer>(d))
    }
    const ts = nowIso()
    localData.volunteers = localData.volunteers.filter((v) => v.unitCode !== unitCode)
    const created = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts }))
    localData.volunteers.push(...created)
    saveLocalDb()
    return created
  },

  async listVolunteers(params: {
    unitCode?: string
    attendedSpecialCamp?: boolean
    verificationStatus?: string
    bloodGroup?: string
    search?: string
  }): Promise<IVolunteer[]> {
    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.unitCode) filter.unitCode = params.unitCode
      if (params.attendedSpecialCamp !== undefined) {
        filter.attendedSpecialCamp = params.attendedSpecialCamp
      }
      if (params.verificationStatus && params.verificationStatus !== 'ALL') {
        filter.verificationStatus = params.verificationStatus
      }
      if (params.bloodGroup && params.bloodGroup !== 'ALL') {
        filter.bloodGroup = params.bloodGroup
      }
      const docs = await VolunteerModel.find(filter).sort({ sNo: 1, name: 1 }).lean()
      let items = docs.map((d) => toPlain<IVolunteer>(d))
      if (params.search?.trim()) {
        items = items.filter((v) =>
          matchesSearch([v.name, v.registerNumber, v.branch, v.umisNumber, v.bloodGroup], params.search),
        )
      }
      return items
    }
    return localData.volunteers
      .filter((v) => {
        if (params.unitCode && v.unitCode !== params.unitCode) return false
        if (
          params.attendedSpecialCamp !== undefined &&
          v.attendedSpecialCamp !== params.attendedSpecialCamp
        ) {
          return false
        }
        if (
          params.verificationStatus &&
          params.verificationStatus !== 'ALL' &&
          v.verificationStatus !== params.verificationStatus
        ) {
          return false
        }
        if (params.bloodGroup && params.bloodGroup !== 'ALL' && v.bloodGroup !== params.bloodGroup) {
          return false
        }
        return matchesSearch(
          [v.name, v.registerNumber, v.branch, v.umisNumber, v.bloodGroup, v.unitCode],
          params.search,
        )
      })
      .sort((a, b) => a.sNo - b.sNo || a.name.localeCompare(b.name))
  },

  async findVolunteerById(id: string): Promise<IVolunteer | null> {
    if (usingMongo) {
      const doc = await VolunteerModel.findById(id).lean()
      return doc ? toPlain<IVolunteer>(doc) : null
    }
    return localData.volunteers.find((v) => v._id === id) ?? null
  },

  async updateVolunteer(id: string, patch: Partial<IVolunteer>): Promise<IVolunteer | null> {
    if (usingMongo) {
      const doc = await VolunteerModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
      return doc ? toPlain<IVolunteer>(doc) : null
    }
    const idx = localData.volunteers.findIndex((v) => v._id === id)
    if (idx === -1) return null
    localData.volunteers[idx] = { ...localData.volunteers[idx], ...patch }
    saveLocalDb()
    return localData.volunteers[idx]
  },

  async getMaxCertificateNumber(): Promise<number> {
    let maxNum = 202600000
    if (usingMongo) {
      const docs = await VolunteerModel.find(
        { certificateSlNo: { $regex: /^2026\d{5,}$/ } },
        { certificateSlNo: 1 },
      ).lean()
      for (const d of docs) {
        const n = Number((d as { certificateSlNo?: string }).certificateSlNo)
        if (Number.isFinite(n) && n > maxNum) maxNum = n
      }
      return maxNum
    }
    for (const v of localData.volunteers) {
      if (v.certificateSlNo && /^2026\d{5,}$/.test(v.certificateSlNo)) {
        const n = Number(v.certificateSlNo)
        if (Number.isFinite(n) && n > maxNum) maxNum = n
      }
    }
    return maxNum
  },

  async verifyUnitVolunteers(
    unitCode: string,
    status: 'verified' | 'changes_requested',
    includeExtra = false,
  ): Promise<IVolunteer[]> {
    const list = await this.listVolunteers({ unitCode })
    const ts = nowIso()
    let nextCert = await this.getMaxCertificateNumber()

    const isEligibleForThisCall = (v: IVolunteer) =>
      includeExtra || v.campQuota !== 'extra' || v.extraCertPermission === 'approved'

    if (usingMongo) {
      const updates = list.filter(isEligibleForThisCall).map((v) => {
        let certNo = v.certificateSlNo
        if (status === 'verified' && (!certNo || !/^2026\d{5,}$/.test(certNo))) {
          nextCert += 1
          certNo = String(nextCert)
        }
        return VolunteerModel.findByIdAndUpdate(
          v._id,
          {
            $set: {
              verificationStatus: status,
              certificateSlNo: status === 'verified' ? certNo : undefined,
              certificateIssuedAt: status === 'verified' ? ts : undefined,
            },
          },
          { new: true },
        ).lean()
      })
      const res = await Promise.all(updates)
      return res.filter(Boolean).map((d) => toPlain<IVolunteer>(d))
    }

    localData.volunteers = localData.volunteers.map((v) => {
      if (v.unitCode !== unitCode || !isEligibleForThisCall(v)) return v
      let certNo = v.certificateSlNo
      if (status === 'verified' && (!certNo || !/^2026\d{5,}$/.test(certNo))) {
        nextCert += 1
        certNo = String(nextCert)
      }
      return {
        ...v,
        verificationStatus: status,
        certificateSlNo: status === 'verified' ? certNo : undefined,
        certificateIssuedAt: status === 'verified' ? ts : undefined,
      }
    })
    saveLocalDb()
    return this.listVolunteers({ unitCode })
  },

  async grantExtraStudentsPermission(
    unitCode: string,
    status: 'verified' | 'changes_requested',
    remarks: string,
    grantedBy: string,
    volunteerIds?: string[],
  ): Promise<IVolunteer[]> {
    const list = await this.listVolunteers({ unitCode })
    const ts = nowIso()
    let nextCert = await this.getMaxCertificateNumber()
    const targetIds = volunteerIds ? new Set(volunteerIds) : null
    const extraPerm = status === 'verified' ? 'approved' : 'rejected'

    const isTarget = (v: IVolunteer) =>
      v.unitCode === unitCode &&
      v.campQuota === 'extra' &&
      (!targetIds || targetIds.has(v._id))

    if (usingMongo) {
      const updates = list.filter(isTarget).map((v) => {
        let certNo = v.certificateSlNo
        if (status === 'verified' && (!certNo || !/^2026\d{5,}$/.test(certNo))) {
          nextCert += 1
          certNo = String(nextCert)
        }
        return VolunteerModel.findByIdAndUpdate(
          v._id,
          {
            $set: {
              verificationStatus: status,
              extraCertRequested: true,
              extraCertPermission: extraPerm,
              extraPermissionGrantedAt: ts,
              extraPermissionGrantedBy: grantedBy,
              extraMasterRemarks: remarks,
              certificateSlNo: status === 'verified' ? certNo : undefined,
              certificateIssuedAt: status === 'verified' ? ts : undefined,
            },
          },
          { new: true },
        ).lean()
      })
      await Promise.all(updates)
      return this.listVolunteers({ unitCode })
    }

    localData.volunteers = localData.volunteers.map((v) => {
      if (!isTarget(v)) return v
      let certNo = v.certificateSlNo
      if (status === 'verified' && (!certNo || !/^2026\d{5,}$/.test(certNo))) {
        nextCert += 1
        certNo = String(nextCert)
      }
      return {
        ...v,
        verificationStatus: status,
        extraCertRequested: true,
        extraCertPermission: extraPerm,
        extraPermissionGrantedAt: ts,
        extraPermissionGrantedBy: grantedBy,
        extraMasterRemarks: remarks,
        certificateSlNo: status === 'verified' ? certNo : undefined,
        certificateIssuedAt: status === 'verified' ? ts : undefined,
      }
    })
    saveLocalDb()
    return this.listVolunteers({ unitCode })
  },

  async deleteVolunteer(id: string): Promise<boolean> {
    if (usingMongo) {
      const res = await VolunteerModel.findByIdAndDelete(id)
      return Boolean(res)
    }
    const before = localData.volunteers.length
    localData.volunteers = localData.volunteers.filter((v) => v._id !== id)
    if (localData.volunteers.length !== before) {
      saveLocalDb()
      return true
    }
    return false
  },

  // ---------- SPECIAL CAMPS ----------
  async insertCamps(rows: Array<Omit<ISpecialCamp, '_id' | 'createdAt' | 'updatedAt'>>): Promise<ISpecialCamp[]> {
    if (usingMongo) {
      const docs = await SpecialCampModel.insertMany(rows)
      return docs.map((d) => toPlain<ISpecialCamp>(d))
    }
    const ts = nowIso()
    const created = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts, updatedAt: ts }))
    localData.camps.push(...created)
    saveLocalDb()
    return created
  },

  async listCamps(params: {
    unitCode?: string
    region?: string
    district?: string
    status?: string
    search?: string
  }): Promise<ISpecialCamp[]> {
    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.unitCode) filter.unitCode = params.unitCode
      if (params.region && params.region !== 'ALL') filter.region = params.region
      if (params.district && params.district !== 'ALL') filter.district = params.district
      if (params.status && params.status !== 'ALL') filter.status = params.status
      const docs = await SpecialCampModel.find(filter).sort({ startDate: -1 }).lean()
      let items = docs.map((d) => toPlain<ISpecialCamp>(d))
      if (params.search?.trim()) {
        items = items.filter((c) =>
          matchesSearch([c.unitCode, c.collegeName, c.adoptedVillage, c.theme, c.district, c.region], params.search),
        )
      }
      return items
    }
    return localData.camps
      .filter((c) => {
        if (params.unitCode && c.unitCode !== params.unitCode) return false
        if (params.region && params.region !== 'ALL' && c.region !== params.region) return false
        if (params.district && params.district !== 'ALL' && c.district !== params.district) return false
        if (params.status && params.status !== 'ALL' && c.status !== params.status) return false
        return matchesSearch(
          [c.unitCode, c.collegeName, c.adoptedVillage, c.theme, c.district, c.region, c.panchayatUnion],
          params.search,
        )
      })
      .sort((a, b) => b.startDate.localeCompare(a.startDate))
  },

  async findCampById(id: string): Promise<ISpecialCamp | null> {
    if (usingMongo) {
      const doc = await SpecialCampModel.findById(id).lean()
      return doc ? toPlain<ISpecialCamp>(doc) : null
    }
    return localData.camps.find((c) => c._id === id) ?? null
  },

  async createCamp(payload: Omit<ISpecialCamp, '_id' | 'createdAt' | 'updatedAt'>): Promise<ISpecialCamp> {
    if (usingMongo) {
      const doc = await SpecialCampModel.create(payload)
      return toPlain<ISpecialCamp>(doc)
    }
    const ts = nowIso()
    const item: ISpecialCamp = { ...payload, _id: newId(), createdAt: ts, updatedAt: ts }
    localData.camps.unshift(item)
    saveLocalDb()
    return item
  },

  async updateCamp(id: string, patch: Partial<ISpecialCamp>): Promise<ISpecialCamp | null> {
    if (usingMongo) {
      const doc = await SpecialCampModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
      return doc ? toPlain<ISpecialCamp>(doc) : null
    }
    const idx = localData.camps.findIndex((c) => c._id === id)
    if (idx === -1) return null
    localData.camps[idx] = { ...localData.camps[idx], ...patch, updatedAt: nowIso() }
    saveLocalDb()
    return localData.camps[idx]
  },

  // ---------- ACTIVITIES & EVENTS ----------
  async insertActivities(rows: Array<Omit<IActivityReport, '_id' | 'createdAt' | 'updatedAt'>>): Promise<IActivityReport[]> {
    if (usingMongo) {
      const docs = await ActivityReportModel.insertMany(rows)
      return docs.map((d) => toPlain<IActivityReport>(d))
    }
    const ts = nowIso()
    const created = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts, updatedAt: ts }))
    localData.activities.push(...created)
    saveLocalDb()
    return created
  },

  async listActivities(params: {
    unitCode?: string
    region?: string
    district?: string
    category?: string
    status?: string
    featuredOnly?: boolean
    search?: string
    sortBy?: string
    sortOrder?: 'asc' | 'desc'
  }): Promise<IActivityReport[]> {
    const sortDir = params.sortOrder === 'asc' ? 1 : -1
    const sortField = params.sortBy || 'eventDate'

    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.unitCode) filter.unitCode = params.unitCode
      if (params.region && params.region !== 'ALL') filter.region = params.region
      if (params.district && params.district !== 'ALL') filter.district = params.district
      if (params.category && params.category !== 'ALL') filter.category = params.category
      if (params.status && params.status !== 'ALL') filter.status = params.status
      if (params.featuredOnly) filter.isFeaturedPublic = true

      const docs = await ActivityReportModel.find(filter)
        .sort({ [sortField]: sortDir })
        .lean()
      let items = docs.map((d) => toPlain<IActivityReport>(d))
      if (params.search?.trim()) {
        items = items.filter((a) =>
          matchesSearch(
            [
              a.title,
              a.category,
              a.description,
              a.highlights,
              a.collegeName,
              a.unitCode,
              a.district,
              a.region,
              a.location,
              ...(a.keywords ?? []),
            ],
            params.search,
          ),
        )
      }
      return items
    }

    let items = localData.activities.filter((a) => {
      if (params.unitCode && a.unitCode !== params.unitCode) return false
      if (params.region && params.region !== 'ALL' && a.region !== params.region) return false
      if (params.district && params.district !== 'ALL' && a.district !== params.district) return false
      if (params.category && params.category !== 'ALL' && a.category !== params.category) return false
      if (params.status && params.status !== 'ALL' && a.status !== params.status) return false
      if (params.featuredOnly && !a.isFeaturedPublic) return false
      return matchesSearch(
        [
          a.title,
          a.category,
          a.description,
          a.highlights,
          a.collegeName,
          a.unitCode,
          a.district,
          a.region,
          a.location,
          ...(a.keywords ?? []),
        ],
        params.search,
      )
    })

    items = [...items].sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortField] ?? ''
      const bv = (b as unknown as Record<string, unknown>)[sortField] ?? ''
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir
      return String(av).localeCompare(String(bv)) * sortDir
    })
    return items
  },

  async findActivityById(id: string): Promise<IActivityReport | null> {
    if (usingMongo) {
      const doc = await ActivityReportModel.findById(id).lean()
      return doc ? toPlain<IActivityReport>(doc) : null
    }
    return localData.activities.find((a) => a._id === id) ?? null
  },

  async createActivity(payload: Omit<IActivityReport, '_id' | 'createdAt' | 'updatedAt'>): Promise<IActivityReport> {
    if (usingMongo) {
      const doc = await ActivityReportModel.create(payload)
      return toPlain<IActivityReport>(doc)
    }
    const ts = nowIso()
    const item: IActivityReport = { ...payload, _id: newId(), createdAt: ts, updatedAt: ts }
    localData.activities.unshift(item)
    saveLocalDb()
    return item
  },

  async updateActivity(id: string, patch: Partial<IActivityReport>): Promise<IActivityReport | null> {
    if (usingMongo) {
      const doc = await ActivityReportModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
      return doc ? toPlain<IActivityReport>(doc) : null
    }
    const idx = localData.activities.findIndex((a) => a._id === id)
    if (idx === -1) return null
    localData.activities[idx] = { ...localData.activities[idx], ...patch, updatedAt: nowIso() }
    saveLocalDb()
    return localData.activities[idx]
  },

  async deleteActivity(id: string): Promise<boolean> {
    if (usingMongo) {
      const res = await ActivityReportModel.findByIdAndDelete(id)
      return Boolean(res)
    }
    const before = localData.activities.length
    localData.activities = localData.activities.filter((a) => a._id !== id)
    if (localData.activities.length !== before) {
      saveLocalDb()
      return true
    }
    return false
  },

  // ---------- DOCUMENTS ----------
  async insertDocuments(rows: Array<Omit<IDocumentSubmission, '_id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    if (usingMongo) {
      await DocumentSubmissionModel.insertMany(rows)
      return
    }
    const ts = nowIso()
    localData.documents.push(...rows.map((r) => ({ ...r, _id: newId(), createdAt: ts, updatedAt: ts })))
    saveLocalDb()
  },

  async listDocuments(params: {
    unitCode?: string
    region?: string
    docType?: string
    status?: string
    search?: string
  }): Promise<IDocumentSubmission[]> {
    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.unitCode) filter.unitCode = params.unitCode
      if (params.region && params.region !== 'ALL') filter.region = params.region
      if (params.docType && params.docType !== 'ALL') filter.docType = params.docType
      if (params.status && params.status !== 'ALL') filter.status = params.status
      const docs = await DocumentSubmissionModel.find(filter).sort({ createdAt: -1 }).lean()
      let items = docs.map((d) => toPlain<IDocumentSubmission>(d))
      if (params.search?.trim()) {
        items = items.filter((d) =>
          matchesSearch([d.title, d.collegeName, d.unitCode, d.docType, d.district], params.search),
        )
      }
      return items
    }
    return localData.documents
      .filter((d) => {
        if (params.unitCode && d.unitCode !== params.unitCode) return false
        if (params.region && params.region !== 'ALL' && d.region !== params.region) return false
        if (params.docType && params.docType !== 'ALL' && d.docType !== params.docType) return false
        if (params.status && params.status !== 'ALL' && d.status !== params.status) return false
        return matchesSearch([d.title, d.collegeName, d.unitCode, d.docType, d.district, d.notes], params.search)
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async createDocument(payload: Omit<IDocumentSubmission, '_id' | 'createdAt' | 'updatedAt'>): Promise<IDocumentSubmission> {
    if (usingMongo) {
      const doc = await DocumentSubmissionModel.create(payload)
      return toPlain<IDocumentSubmission>(doc)
    }
    const ts = nowIso()
    const item: IDocumentSubmission = { ...payload, _id: newId(), createdAt: ts, updatedAt: ts }
    localData.documents.unshift(item)
    saveLocalDb()
    return item
  },

  async updateDocument(id: string, patch: Partial<IDocumentSubmission>): Promise<IDocumentSubmission | null> {
    if (usingMongo) {
      const doc = await DocumentSubmissionModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
      return doc ? toPlain<IDocumentSubmission>(doc) : null
    }
    const idx = localData.documents.findIndex((d) => d._id === id)
    if (idx === -1) return null
    localData.documents[idx] = { ...localData.documents[idx], ...patch, updatedAt: nowIso() }
    saveLocalDb()
    return localData.documents[idx]
  },

  // ---------- NEWS & UPDATES ----------
  async insertNews(rows: Array<Omit<INewsItem, '_id' | 'createdAt' | 'updatedAt'>>): Promise<void> {
    if (usingMongo) {
      await NewsItemModel.deleteMany({})
      await NewsItemModel.insertMany(rows)
      return
    }
    const ts = nowIso()
    localData.news = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts, updatedAt: ts }))
    saveLocalDb()
  },

  async listNews(onlyPublished = false): Promise<INewsItem[]> {
    if (usingMongo) {
      const filter = onlyPublished ? { isPublished: true } : {}
      const docs = await NewsItemModel.find(filter)
        .sort({ pinned: -1, publishedDate: -1 })
        .lean()
      return docs.map((d) => toPlain<INewsItem>(d))
    }
    return localData.news
      .filter((n) => !onlyPublished || n.isPublished)
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedDate.localeCompare(a.publishedDate))
  },

  async createNews(payload: Omit<INewsItem, '_id' | 'createdAt' | 'updatedAt'>): Promise<INewsItem> {
    if (usingMongo) {
      const doc = await NewsItemModel.create(payload)
      return toPlain<INewsItem>(doc)
    }
    const ts = nowIso()
    const item: INewsItem = { ...payload, _id: newId(), createdAt: ts, updatedAt: ts }
    localData.news.unshift(item)
    saveLocalDb()
    return item
  },

  async updateNews(id: string, patch: Partial<INewsItem>): Promise<INewsItem | null> {
    if (usingMongo) {
      const doc = await NewsItemModel.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
      return doc ? toPlain<INewsItem>(doc) : null
    }
    const idx = localData.news.findIndex((n) => n._id === id)
    if (idx === -1) return null
    localData.news[idx] = { ...localData.news[idx], ...patch, updatedAt: nowIso() }
    saveLocalDb()
    return localData.news[idx]
  },

  async deleteNews(id: string): Promise<boolean> {
    if (usingMongo) {
      const res = await NewsItemModel.findByIdAndDelete(id)
      return Boolean(res)
    }
    const before = localData.news.length
    localData.news = localData.news.filter((n) => n._id !== id)
    if (localData.news.length !== before) {
      saveLocalDb()
      return true
    }
    return false
  },

  // ---------- VERIFICATION MESSAGES (PO -> MASTER) ----------
  async insertMessages(
    rows: Array<Omit<IVerificationMessage, '_id' | 'createdAt'>>,
  ): Promise<void> {
    if (usingMongo) {
      await VerificationMessageModel.deleteMany({})
      await VerificationMessageModel.insertMany(rows)
      return
    }
    const ts = nowIso()
    localData.messages = rows.map((r) => ({ ...r, _id: newId(), createdAt: ts }))
    saveLocalDb()
  },

  async listMessages(params: { unitCode?: string; status?: string } = {}): Promise<IVerificationMessage[]> {
    if (usingMongo) {
      const filter: Record<string, unknown> = {}
      if (params.unitCode) filter.unitCode = params.unitCode
      if (params.status && params.status !== 'ALL') filter.status = params.status
      const docs = await VerificationMessageModel.find(filter).sort({ createdAt: -1 }).lean()
      return docs.map((d) => toPlain<IVerificationMessage>(d))
    }
    return localData.messages
      .filter((m) => {
        if (params.unitCode && m.unitCode !== params.unitCode) return false
        if (params.status && params.status !== 'ALL' && m.status !== params.status) return false
        return true
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  async createMessage(
    payload: Omit<IVerificationMessage, '_id' | 'createdAt'>,
  ): Promise<IVerificationMessage> {
    if (usingMongo) {
      const doc = await VerificationMessageModel.create(payload)
      return toPlain<IVerificationMessage>(doc)
    }
    const item: IVerificationMessage = { ...payload, _id: newId(), createdAt: nowIso() }
    localData.messages.unshift(item)
    saveLocalDb()
    return item
  },

  async updateMessage(
    id: string,
    patch: Partial<IVerificationMessage>,
  ): Promise<IVerificationMessage | null> {
    if (usingMongo) {
      const doc = await VerificationMessageModel.findByIdAndUpdate(
        id,
        { $set: patch },
        { new: true },
      ).lean()
      return doc ? toPlain<IVerificationMessage>(doc) : null
    }
    const idx = localData.messages.findIndex((m) => m._id === id)
    if (idx === -1) return null
    localData.messages[idx] = { ...localData.messages[idx], ...patch }
    saveLocalDb()
    return localData.messages[idx]
  },

  async resolveUnitMessages(
    unitCode: string,
    status: 'verified' | 'changes_requested',
    masterReply: string,
    requestType?: 'unit_camp' | 'extra_students',
  ): Promise<void> {
    const ts = nowIso()
    if (usingMongo) {
      const filter: Record<string, unknown> = { unitCode, status: 'pending' }
      if (requestType) filter.requestType = requestType
      await VerificationMessageModel.updateMany(filter, {
        $set: { status, masterReply, resolvedAt: ts },
      })
      return
    }
    localData.messages = localData.messages.map((m) => {
      if (m.unitCode !== unitCode || m.status !== 'pending') return m
      if (requestType && (m.requestType || 'unit_camp') !== requestType) return m
      return { ...m, status, masterReply, resolvedAt: ts }
    })
    saveLocalDb()
  },

  // ---------- SITE CONFIG (NO-CODE PUBLIC PAGE CMS) ----------
  async getSiteConfig(): Promise<ISiteConfig | null> {
    if (usingMongo) {
      const doc = await SiteConfigModel.findOne().lean()
      return doc ? toPlain<ISiteConfig>(doc) : null
    }
    return localData.siteConfig
  },

  async upsertSiteConfig(payload: Omit<ISiteConfig, '_id' | 'updatedAt'>): Promise<ISiteConfig> {
    if (usingMongo) {
      const existing = await SiteConfigModel.findOne()
      if (existing) {
        Object.assign(existing, payload)
        await existing.save()
        return toPlain<ISiteConfig>(existing)
      }
      const doc = await SiteConfigModel.create(payload)
      return toPlain<ISiteConfig>(doc)
    }
    const next: ISiteConfig = {
      ...payload,
      _id: localData.siteConfig?._id || newId(),
      updatedAt: nowIso(),
    }
    localData.siteConfig = next
    saveLocalDb()
    return next
  },
}
