import {
  AlertTriangle,
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  FileUp,
  LogOut,
  Plus,
  Send,
  Tent,
  Trash2,
  Users,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { FilePickerButton } from '../components/ui/FilePickerButton'
import { usePortal } from '../context/PortalContext'
import { apiRequest, downloadWithAuth } from '../lib/api'
import type {
  ActivityReport,
  DocumentSubmission,
  NssUnit,
  SpecialCamp,
  VerificationMessage,
  Volunteer,
} from '../types/portal'

type UnitTab = 'volunteers' | 'extra' | 'camp' | 'activities' | 'documents' | 'profile'

const ACTIVITY_CATEGORIES = [
  'Blood Donation',
  'Tree Plantation',
  'Health Awareness',
  'Village Outreach',
  'Cleanliness Drive',
  'Digital Literacy',
  'Special Camp',
  'Disaster Management',
]

function StatusPill({ status }: { status: string }) {
  const cls =
    status === 'verified'
      ? 'bg-emerald-100 text-emerald-800'
      : status === 'changes_requested'
        ? 'bg-red-100 text-red-800'
        : 'bg-amber-100 text-amber-900'
  return (
    <span className={`inline-flex items-center rounded-full px-3.5 py-1 text-xs font-extrabold uppercase ${cls}`}>
      {status.replace('_', ' ')}
    </span>
  )
}

export function UnitDashboardPage() {
  const { user, authLoading, logout } = usePortal()
  const navigate = useNavigate()
  const [tab, setTab] = useState<UnitTab>('volunteers')
  const [unit, setUnit] = useState<NssUnit | null>(null)
  const [volunteers, setVolunteers] = useState<Volunteer[]>([])
  const [camps, setCamps] = useState<SpecialCamp[]>([])
  const [activities, setActivities] = useState<ActivityReport[]>([])
  const [documents, setDocuments] = useState<DocumentSubmission[]>([])
  const [messages, setMessages] = useState<VerificationMessage[]>([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  const [volForm, setVolForm] = useState({
    name: '',
    registerNumber: '',
    yearOfStudy: '2nd Year',
    branch: 'B.E. CSE',
    umisNumber: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    community: 'OC' as 'OC' | 'OBC' | 'BC' | 'MBC' | 'SC' | 'ST',
    bloodGroup: 'O+',
    attendedSpecialCamp: true,
  })
  const [excelFiles, setExcelFiles] = useState<File[]>([])
  const [extraExcelFiles, setExtraExcelFiles] = useState<File[]>([])

  const [extraForm, setExtraForm] = useState({
    name: '',
    registerNumber: '',
    yearOfStudy: '2nd Year',
    branch: 'B.E. CSE',
    umisNumber: '',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    community: 'OC' as 'OC' | 'OBC' | 'BC' | 'MBC' | 'SC' | 'ST',
    bloodGroup: 'O+',
    extraReason: '',
  })

  const [verifyMsg, setVerifyMsg] = useState('')
  const [extraRequestMsg, setExtraRequestMsg] = useState('')

  const [campForm, setCampForm] = useState({
    theme: 'Youth for My Bharat & Digital Literacy',
    adoptedVillage: '',
    panchayatUnion: '',
    venueAddress: '',
    contactPerson: '',
    contactPhone: '',
    startDate: '2026-01-06',
    endDate: '2026-01-12',
    plannedCampers: 50,
    conveyanceMode: 'College Bus',
    distanceKm: 18,
    deputedStaff: '',
  })
  const [campProposalFiles, setCampProposalFiles] = useState<File[]>([])

  const [actForm, setActForm] = useState({
    title: '',
    category: 'Blood Donation',
    eventDate: new Date().toISOString().slice(0, 10),
    location: '',
    participantsCount: 50,
    beneficiariesCount: 150,
    bloodUnitsCollected: 0,
    saplingsPlanted: 0,
    description: '',
    highlights: '',
  })
  const [actFormFiles, setActFormFiles] = useState<File[]>([])
  const [actPhotos, setActPhotos] = useState<File[]>([])

  const [docForm, setDocForm] = useState({
    docType: 'uc_regular',
    title: '',
    amountRs: '',
    notes: '',
  })
  const [docFiles, setDocFiles] = useState<File[]>([])

  const unitCode = user?.unitCode || ''

  const loadWorkspace = useCallback(async () => {
    if (!unitCode) return
    setLoading(true)
    try {
      const data = await apiRequest<{
        unit: NssUnit
        volunteers: Volunteer[]
        camps: SpecialCamp[]
        activities: ActivityReport[]
        documents: DocumentSubmission[]
        messages: VerificationMessage[]
      }>(`/api/units/${unitCode}`)
      setUnit(data.unit)
      setVolunteers(data.volunteers)
      setCamps(data.camps)
      setActivities(data.activities)
      setDocuments(data.documents)
      setMessages(data.messages || [])
      setCampForm((prev) => ({
        ...prev,
        adoptedVillage: prev.adoptedVillage || data.unit.adoptedVillage || '',
      }))
    } finally {
      setLoading(false)
    }
  }, [unitCode])

  useEffect(() => {
    if (unitCode) void loadWorkspace()
  }, [unitCode, loadWorkspace])

  const regularCampVolunteers = useMemo(
    () => volunteers.filter((v) => v.attendedSpecialCamp && v.campQuota !== 'extra'),
    [volunteers],
  )
  const extraCampVolunteers = useMemo(
    () => volunteers.filter((v) => v.attendedSpecialCamp && v.campQuota === 'extra'),
    [volunteers],
  )
  const regularLimitReached = regularCampVolunteers.length >= 50

  const campDurationDays = useMemo(() => {
    const s = Date.parse(campForm.startDate)
    const e = Date.parse(campForm.endDate)
    if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0
    return Math.floor((e - s) / 86400000) + 1
  }, [campForm.startDate, campForm.endDate])

  if (!authLoading && (!user || user.role !== 'unit')) {
    return <Navigate to="/login" replace />
  }

  const notify = (msg: string) => {
    setErrorMsg('')
    setToast(msg)
    window.setTimeout(() => setToast(''), 4500)
  }

  const showError = (err: unknown) => {
    setToast('')
    setErrorMsg(err instanceof Error ? err.message : 'Action failed')
  }

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault()
    if (!unit) return
    try {
      const updated = await apiRequest<NssUnit>(`/api/units/${unit.unitCode}`, {
        method: 'PUT',
        body: JSON.stringify({
          poName: unit.poName,
          poPhone: unit.poPhone,
          poTrained: unit.poTrained,
          principalName: unit.principalName,
          adoptedVillage: unit.adoptedVillage,
          unitType: unit.unitType,
          enrolledTotal: unit.enrolledTotal,
          campStrength: unit.campStrength,
          enrollmentSummary: unit.enrollmentSummary,
        }),
      })
      setUnit(updated)
      notify('Unit profile & enrollment summary saved.')
    } catch (err) {
      showError(err)
    }
  }

  const addRegularVolunteer = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest(`/api/units/${unitCode}/volunteers`, {
        method: 'POST',
        body: JSON.stringify({ ...volForm, campQuota: 'regular' }),
      })
      setVolForm({ ...volForm, name: '', registerNumber: '', umisNumber: '' })
      await loadWorkspace()
      notify('Volunteer added to Regular Unit Roster.')
    } catch (err) {
      showError(err)
    }
  }

  const addExtraVolunteer = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await apiRequest(`/api/units/${unitCode}/volunteers`, {
        method: 'POST',
        body: JSON.stringify({
          ...extraForm,
          attendedSpecialCamp: true,
          campQuota: 'extra',
        }),
      })
      setExtraForm({ ...extraForm, name: '', registerNumber: '', umisNumber: '', extraReason: '' })
      await loadWorkspace()
      notify('Extra camp volunteer submitted! Send verification request to Master to unlock certificate.')
    } catch (err) {
      showError(err)
    }
  }

  const importVolunteerExcel = async (e: FormEvent, quotaMode: 'auto' | 'extra') => {
    e.preventDefault()
    const targetFile = quotaMode === 'extra' ? extraExcelFiles[0] : excelFiles[0]
    if (!targetFile) return
    try {
      const fd = new FormData()
      fd.append('file', targetFile)
      fd.append('quotaMode', quotaMode)
      if (quotaMode === 'extra') {
        fd.append('extraReason', 'Bulk uploaded via Extra Camp Excel sheet')
      }
      const res = await apiRequest<{ importedCount: number }>(
        `/api/units/${unitCode}/volunteers/import-excel`,
        { method: 'POST', body: fd },
      )
      if (quotaMode === 'extra') setExtraExcelFiles([])
      else setExcelFiles([])
      await loadWorkspace()
      notify(`Imported ${res.importedCount} volunteers from Excel!`)
    } catch (err) {
      showError(err)
    }
  }

  const sendVerificationRequest = async (e: FormEvent) => {
    e.preventDefault()
    const msg =
      verifyMsg.trim() ||
      `Submitting ${regularCampVolunteers.length} regular camp volunteer details for Master verification.`
    try {
      await apiRequest(`/api/units/${unitCode}/request-verification`, {
        method: 'POST',
        body: JSON.stringify({ message: msg }),
      })
      setVerifyMsg('')
      await loadWorkspace()
      notify('Verification request message sent to Master Coordinator!')
    } catch (err) {
      showError(err)
    }
  }

  const sendExtraCertRequest = async (e: FormEvent) => {
    e.preventDefault()
    const msg =
      extraRequestMsg.trim() ||
      `Requesting Master permission to issue certificates for ${extraCampVolunteers.length} Extra Camp Students beyond the 50 regular quota.`
    try {
      await apiRequest(`/api/units/${unitCode}/request-extra-certificates`, {
        method: 'POST',
        body: JSON.stringify({ message: msg }),
      })
      setExtraRequestMsg('')
      await loadWorkspace()
      notify('Extra student certificate permission request sent to Master Coordinator!')
    } catch (err) {
      showError(err)
    }
  }

  const deleteVolunteer = async (id: string) => {
    await apiRequest(`/api/units/${unitCode}/volunteers/${id}`, { method: 'DELETE' })
    await loadWorkspace()
  }

  const submitCamp = async (e: FormEvent) => {
    e.preventDefault()
    if (campDurationDays < 7) {
      showError(new Error(`Special Camp must be at least 7 days (currently ${campDurationDays} days).`))
      return
    }
    try {
      const fd = new FormData()
      Object.entries(campForm).forEach(([k, v]) => fd.append(k, String(v)))
      fd.append('durationDays', String(campDurationDays))
      if (campProposalFiles[0]) fd.append('proposalFile', campProposalFiles[0])
      await apiRequest(`/api/units/${unitCode}/camps`, { method: 'POST', body: fd })
      setCampProposalFiles([])
      await loadWorkspace()
      notify('7+ Day Special Camp proposal submitted for Master verification.')
    } catch (err) {
      showError(err)
    }
  }

  const submitActivity = async (e: FormEvent) => {
    e.preventDefault()
    try {
      const fd = new FormData()
      Object.entries(actForm).forEach(([k, v]) => fd.append(k, String(v)))
      if (actFormFiles[0]) fd.append('filledForm', actFormFiles[0])
      actPhotos.forEach((p) => fd.append('photos', p))
      await apiRequest(`/api/units/${unitCode}/activities`, { method: 'POST', body: fd })
      setActForm({ ...actForm, title: '', description: '', highlights: '' })
      setActFormFiles([])
      setActPhotos([])
      await loadWorkspace()
      notify('Activity report submitted to Master Coordinator!')
    } catch (err) {
      showError(err)
    }
  }

  const submitDocument = async (e: FormEvent) => {
    e.preventDefault()
    if (!docFiles[0]) return
    try {
      const fd = new FormData()
      fd.append('file', docFiles[0])
      fd.append('docType', docForm.docType)
      fd.append('title', docForm.title || docFiles[0].name)
      if (docForm.amountRs) fd.append('amountRs', docForm.amountRs)
      fd.append('notes', docForm.notes)
      await apiRequest(`/api/units/${unitCode}/documents`, { method: 'POST', body: fd })
      setDocForm({ docType: 'uc_regular', title: '', amountRs: '', notes: '' })
      setDocFiles([])
      await loadWorkspace()
      notify('Document uploaded for Master verification.')
    } catch (err) {
      showError(err)
    }
  }

  const verifiedVolunteersCount = volunteers.filter(
    (v) =>
      v.verificationStatus === 'verified' &&
      v.attendedSpecialCamp &&
      (v.campQuota !== 'extra' || v.extraCertPermission === 'approved'),
  ).length
  const todayIso = new Date().toISOString().slice(0, 10)
  const completedVerifiedCamp = camps.find(
    (c) => c.status === 'verified' && Boolean(c.endDate) && c.endDate <= todayIso,
  )
  const ongoingVerifiedCamp = camps.find(
    (c) => c.status === 'verified' && Boolean(c.endDate) && c.endDate > todayIso,
  )
  const certificatesUnlocked = Boolean(completedVerifiedCamp) && verifiedVolunteersCount > 0

  return (
    <div className="min-h-screen bg-[#fcfbf7] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Unit Command Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#0b2247] to-[#133468] p-7 text-white shadow-xl">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-full bg-[#f59e0b] px-4 py-1 text-sm font-extrabold text-[#0b2247]">
                  UNIT CODE: {unitCode}
                </span>
                {unit && <StatusPill status={unit.verificationStatus} />}
                {unit && (
                  <span className="rounded-full bg-white/15 px-3.5 py-1 text-sm font-semibold text-slate-100">
                    {unit.region} Region · {unit.district}
                  </span>
                )}
              </div>
              <h1 className="mt-3 font-serif text-3xl font-extrabold sm:text-4xl">
                {unit?.displayUnitName || `NSS Unit ${unitCode}`}
              </h1>
              <p className="mt-1.5 text-base text-slate-200">
                Programme Officer: <strong>{unit?.poName}</strong> · Regular Camp:{' '}
                <strong>{regularCampVolunteers.length}/50</strong> · Extra Camp:{' '}
                <strong>{extraCampVolunteers.length}</strong>
              </p>
              {unit?.masterRemarks && (
                <p className="mt-3 rounded-xl bg-white/10 px-4 py-2.5 text-sm text-[#fbbf24]">
                  <strong>Master Remarks:</strong> {unit.masterRemarks}
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => downloadWithAuth(`/api/units/${unitCode}/dossier.pdf`)}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0b2247] shadow hover:bg-slate-100"
              >
                <Download size={16} /> Unit Record PDF
              </button>
              <button
                type="button"
                disabled={!certificatesUnlocked}
                title={
                  !completedVerifiedCamp
                    ? ongoingVerifiedCamp
                      ? `Unlocks after camp ends on ${ongoingVerifiedCamp.endDate}`
                      : 'Complete a Master-verified 7-day Special Camp to unlock certificates'
                    : undefined
                }
                onClick={() => downloadWithAuth(`/api/units/${unitCode}/certificates.pdf`)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#f59e0b] px-5 py-3 text-sm font-extrabold text-[#0b2247] shadow hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Award size={16} />{' '}
                {certificatesUnlocked
                  ? `Download Certificates (${verifiedVolunteersCount})`
                  : ongoingVerifiedCamp
                    ? `Unlocks After Camp (${ongoingVerifiedCamp.endDate})`
                    : 'Locked Until Camp Completed'}
              </button>
              <button
                type="button"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-[#b91c1c] px-5 py-3 text-sm font-bold text-white hover:bg-[#991b1b]"
              >
                <LogOut size={16} /> Logout
              </button>
            </div>
          </div>
        </div>

        {toast && (
          <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3.5 text-base font-bold text-emerald-900 shadow-sm">
            {toast}
          </div>
        )}
        {errorMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-2xl border border-red-300 bg-red-50 px-5 py-3.5 text-base font-bold text-red-900 shadow-sm">
            <AlertTriangle size={18} /> {errorMsg}
          </div>
        )}

        {/* Large Readable Navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
          {[
            {
              id: 'volunteers',
              label: `Regular Volunteers (${regularCampVolunteers.length}/50)`,
              icon: Users,
            },
            {
              id: 'extra',
              label: `Extra Camp Students (${extraCampVolunteers.length})`,
              icon: Plus,
            },
            { id: 'camp', label: `Special Camp Min 7 Days (${camps.length})`, icon: Tent },
            { id: 'activities', label: `Events & Reports (${activities.length})`, icon: CalendarDays },
            { id: 'documents', label: `UC & Forms (${documents.length})`, icon: FileUp },
            { id: 'profile', label: 'Unit Profile', icon: Building2 },
          ].map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as UnitTab)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[#0b2247] text-white shadow'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon size={16} /> {item.label}
              </button>
            )
          })}
        </div>

        {loading ? (
          <p className="py-16 text-center text-base font-semibold text-[#0b2247]">
            Loading unit workspace...
          </p>
        ) : (
          <div className="mt-6 space-y-6">
            {/* PO -> MASTER VERIFICATION REQUEST BOX */}
            {(tab === 'volunteers' || tab === 'extra' || tab === 'camp') && (
              <div className="grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:grid-cols-12">
                <form onSubmit={sendVerificationRequest} className="space-y-3 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                      Send Verification Message to Master Coordinator
                    </h2>
                    <span className="rounded-full bg-amber-100 px-3.5 py-1 text-sm font-bold text-amber-900">
                      Regular: {regularCampVolunteers.length}/50 · Extra: {extraCampVolunteers.length}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
                    Submit student camp attendance and camp dates, then send a verification message.
                    Once verified by Master, every verified student gets an individual certificate
                    number (e.g. 202600001) ready for download.
                  </p>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      value={verifyMsg}
                      onChange={(e) => setVerifyMsg(e.target.value)}
                      placeholder={`Requesting Master verification for ${regularCampVolunteers.length} regular + ${extraCampVolunteers.length} extra camp students...`}
                      className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-base"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0b2247] px-5 py-3 text-sm font-bold text-white hover:bg-[#b91c1c]"
                    >
                      <Send size={16} /> Send Request
                    </button>
                  </div>
                </form>

                <div className="rounded-2xl bg-slate-50 p-4 lg:col-span-5">
                  <p className="text-sm font-bold uppercase tracking-wider text-slate-600">
                    Recent Verification Requests ({messages.length})
                  </p>
                  {messages.length === 0 ? (
                    <p className="mt-2 text-sm text-slate-500">No requests sent yet.</p>
                  ) : (
                    <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto text-sm">
                      {messages.map((m) => (
                        <li key={m._id} className="rounded-xl border border-slate-200 bg-white p-3">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#0b2247]">
                              Reg {m.regularCampCount} · Extra {m.extraCampCount}
                            </span>
                            <StatusPill status={m.status} />
                          </div>
                          <p className="mt-1 text-slate-700">{m.message}</p>
                          {m.masterReply && (
                            <p className="mt-1 font-bold text-emerald-700">
                              Master: {m.masterReply}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* TAB 1: REGULAR VOLUNTEERS + BULK EXCEL IMPORT */}
            {tab === 'volunteers' && (
              <div className="space-y-6">
                <div className="grid gap-6 lg:grid-cols-12">
                  <form
                    onSubmit={(e) => void importVolunteerExcel(e, 'auto')}
                    className="rounded-3xl bg-[#0b2247] p-6 text-white shadow-md lg:col-span-5"
                  >
                    <p className="text-sm font-bold uppercase tracking-wider text-[#fbbf24]">
                      Bulk Excel Upload (Up to 100 Volunteers)
                    </p>
                    <h3 className="mt-1 font-serif text-2xl font-bold">
                      Upload Students via Excel
                    </h3>
                    <p className="mt-2 text-sm text-slate-200">
                      Download the Excel template, fill student rows, and upload. First 50 campers
                      go into Regular Camp; additional students go into Extra Camp automatically.
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <a
                        href="/templates/volunteers-name-list-template.xlsx"
                        download
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-bold text-[#fbbf24] hover:bg-white/25"
                      >
                        <FileSpreadsheet size={15} /> Blank Official Template (.xlsx)
                      </a>
                      <a
                        href="/api/public/sample-volunteers-excel.xlsx"
                        download
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-sm font-bold text-white hover:bg-white/25"
                      >
                        <Download size={15} /> Sample Filled Excel (.xlsx)
                      </a>
                    </div>

                    <div className="mt-5">
                      <FilePickerButton
                        label="Choose Excel File (.xlsx)"
                        accept=".xlsx,.xls,.csv"
                        files={excelFiles}
                        onChange={setExcelFiles}
                        variant="gold"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={excelFiles.length === 0}
                      className="mt-4 w-full rounded-xl bg-[#b91c1c] py-3 text-sm font-bold text-white hover:bg-[#991b1b] disabled:opacity-45"
                    >
                      Import Excel Student Roster
                    </button>
                  </form>

                  <form
                    onSubmit={addRegularVolunteer}
                    className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-7"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                        Add Student Volunteer (Camp: {regularCampVolunteers.length}/50)
                      </h3>
                      {regularLimitReached && (
                        <button
                          type="button"
                          onClick={() => setTab('extra')}
                          className="rounded-xl bg-[#b91c1c] px-4 py-2 text-sm font-bold text-white"
                        >
                          50 Limit Full · Add in Extra Tab →
                        </button>
                      )}
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <input
                        required
                        placeholder="Student Name *"
                        value={volForm.name}
                        onChange={(e) => setVolForm({ ...volForm, name: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <input
                        required
                        placeholder="Register No. *"
                        value={volForm.registerNumber}
                        onChange={(e) => setVolForm({ ...volForm, registerNumber: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <input
                        placeholder="Branch (e.g. B.E. CSE)"
                        value={volForm.branch}
                        onChange={(e) => setVolForm({ ...volForm, branch: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <input
                        placeholder="UMIS Number"
                        value={volForm.umisNumber}
                        onChange={(e) => setVolForm({ ...volForm, umisNumber: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <select
                        value={volForm.gender}
                        onChange={(e) =>
                          setVolForm({ ...volForm, gender: e.target.value as 'Male' | 'Female' })
                        }
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                      </select>
                      <select
                        value={volForm.community}
                        onChange={(e) =>
                          setVolForm({
                            ...volForm,
                            community: e.target.value as Volunteer['community'],
                          })
                        }
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      >
                        <option value="OC">OC</option>
                        <option value="OBC">OBC</option>
                        <option value="BC">BC</option>
                        <option value="MBC">MBC</option>
                        <option value="SC">SC</option>
                        <option value="ST">ST</option>
                      </select>
                      <input
                        placeholder="Blood Group (e.g. O+)"
                        value={volForm.bloodGroup}
                        onChange={(e) => setVolForm({ ...volForm, bloodGroup: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <label className="flex items-center gap-2 text-sm font-bold text-[#0b2247]">
                        <input
                          type="checkbox"
                          checked={volForm.attendedSpecialCamp}
                          onChange={(e) =>
                            setVolForm({ ...volForm, attendedSpecialCamp: e.target.checked })
                          }
                        />
                        Attended Special Camp
                      </label>
                      <button
                        type="submit"
                        disabled={volForm.attendedSpecialCamp && regularLimitReached}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#b91c1c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b] disabled:opacity-40"
                      >
                        <Plus size={16} /> Add Student
                      </button>
                    </div>
                  </form>
                </div>

                {/* Roster Table */}
                <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                  <table className="w-full text-left text-base">
                    <thead className="border-b border-slate-200 text-sm uppercase text-slate-600">
                      <tr>
                        <th className="py-3 pr-3">S.No</th>
                        <th className="py-3 pr-3">Student & Reg No.</th>
                        <th className="py-3 pr-3">Branch / Year</th>
                        <th className="py-3 pr-3">Cert No.</th>
                        <th className="py-3 pr-3">Camp Quota</th>
                        <th className="py-3 pr-3">Status</th>
                        <th className="py-3 text-right">Certificate / Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {volunteers.map((v, i) => (
                        <tr key={v._id}>
                          <td className="py-3.5 pr-3 font-bold">{i + 1}</td>
                          <td className="py-3.5 pr-3">
                            <p className="font-bold text-[#0b2247]">{v.name}</p>
                            <p className="text-sm text-slate-500">
                              {v.registerNumber} · Blood: {v.bloodGroup}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 text-sm">
                            {v.branch} · {v.yearOfStudy}
                          </td>
                          <td className="py-3.5 pr-3 font-mono text-sm font-bold text-[#0b2247]">
                            {v.certificateSlNo || 'Pending'}
                          </td>
                          <td className="py-3.5 pr-3 text-sm font-bold">
                            {!v.attendedSpecialCamp ? (
                              <span className="text-slate-500">Regular Unit</span>
                            ) : v.campQuota === 'extra' ? (
                              <span className="rounded-full bg-amber-100 px-3 py-1 text-amber-900">
                                Extra Beyond 50
                              </span>
                            ) : (
                              <span className="rounded-full bg-blue-50 px-3 py-1 text-[#0b2247]">
                                Regular (50 Cap)
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 pr-3">
                            <StatusPill status={v.verificationStatus} />
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {v.verificationStatus === 'verified' && v.attendedSpecialCamp ? (
                                v.campQuota === 'extra' && v.extraCertPermission !== 'approved' ? (
                                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                                    Needs Extra Permission
                                  </span>
                                ) : completedVerifiedCamp ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadWithAuth(
                                        `/api/units/${unitCode}/certificates.pdf?volunteerId=${v._id}`,
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2247] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#b91c1c]"
                                  >
                                    <Award size={14} /> Certificate PDF
                                  </button>
                                ) : (
                                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                                    After Camp Ends
                                  </span>
                                )
                              ) : null}
                              <button
                                type="button"
                                onClick={() => void deleteVolunteer(v._id)}
                                className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                                title="Remove volunteer"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 2: EXTRA CAMP VOLUNTEERS (BOTH MANUAL FORM + EXCEL UPLOAD) */}
            {tab === 'extra' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="space-y-6 lg:col-span-5">
                  <form
                    onSubmit={addExtraVolunteer}
                    className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md"
                  >
                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900">
                      BEYOND 50-CAMPERS LIMIT
                    </span>
                    <h2 className="mt-2 font-serif text-2xl font-bold text-[#0b2247]">
                      Add Extra Camp Student
                    </h2>
                    <div className="mt-4 space-y-3">
                      <input
                        required
                        placeholder="Student Full Name *"
                        value={extraForm.name}
                        onChange={(e) => setExtraForm({ ...extraForm, name: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          placeholder="Register No. *"
                          value={extraForm.registerNumber}
                          onChange={(e) =>
                            setExtraForm({ ...extraForm, registerNumber: e.target.value })
                          }
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                        />
                        <input
                          placeholder="Branch (e.g. B.E. ECE)"
                          value={extraForm.branch}
                          onChange={(e) => setExtraForm({ ...extraForm, branch: e.target.value })}
                          className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                        />
                      </div>
                      <textarea
                        required
                        rows={2}
                        placeholder="Justification for Extra Student beyond 50 *"
                        value={extraForm.extraReason}
                        onChange={(e) => setExtraForm({ ...extraForm, extraReason: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                      <button
                        type="submit"
                        className="w-full rounded-xl bg-[#b91c1c] py-3 text-sm font-bold text-white hover:bg-[#991b1b]"
                      >
                        Add Extra Student
                      </button>
                    </div>
                  </form>

                  <form
                    onSubmit={(e) => void importVolunteerExcel(e, 'extra')}
                    className="rounded-3xl bg-[#0b2247] p-6 text-white shadow-md"
                  >
                    <h3 className="font-serif text-xl font-bold">
                      Or Upload Extra Camp Students via Excel
                    </h3>
                    <p className="mt-1 text-sm text-slate-200">
                      Use the official Excel template to upload multiple Extra campers at once.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a
                        href="/templates/volunteers-name-list-template.xlsx"
                        download
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#fbbf24] underline"
                      >
                        <FileSpreadsheet size={15} /> Download Excel Template
                      </a>
                      <a
                        href="/api/public/sample-volunteers-excel.xlsx"
                        download
                        className="inline-flex items-center gap-1.5 text-sm font-bold text-white underline"
                      >
                        Sample Excel
                      </a>
                    </div>
                    <div className="mt-4">
                      <FilePickerButton
                        label="Choose Extra Excel File"
                        accept=".xlsx,.xls,.csv"
                        files={extraExcelFiles}
                        onChange={setExtraExcelFiles}
                        variant="gold"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={extraExcelFiles.length === 0}
                      className="mt-4 w-full rounded-xl bg-[#b91c1c] py-2.5 text-sm font-bold text-white disabled:opacity-45"
                    >
                      Import Extra Students Excel
                    </button>
                  </form>
                </div>

                <div className="space-y-6 lg:col-span-7">
                  {/* PO -> MASTER EXTRA STUDENT CERTIFICATE PERMISSION REQUEST PANEL */}
                  <form
                    onSubmit={sendExtraCertRequest}
                    className="rounded-3xl border-2 border-[#b91c1c]/30 bg-amber-50 p-6 shadow-md"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                        Send Certificate Request to Master for Extra Students
                      </h3>
                      <span className="rounded-full bg-[#b91c1c] px-3.5 py-1 text-xs font-bold text-white">
                        {
                          extraCampVolunteers.filter((v) => v.extraCertPermission === 'approved')
                            .length
                        }{' '}
                        Permitted / {extraCampVolunteers.length} Extra
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700">
                      Extra campers beyond the 50 regular quota require you to{' '}
                      <strong>send a Certificate Request to the Master Coordinator</strong>. Only
                      after Master verifies and grants permission (and the camp completes) can Extra
                      Student certificates be downloaded.
                    </p>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                      <input
                        value={extraRequestMsg}
                        onChange={(e) => setExtraRequestMsg(e.target.value)}
                        placeholder={`Justification for ${extraCampVolunteers.length} Extra Student(s) certificate permission...`}
                        className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base"
                      />
                      <button
                        type="submit"
                        disabled={extraCampVolunteers.length === 0}
                        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b] disabled:opacity-45"
                      >
                        <Send size={15} /> Request Extra Certificate Permission
                      </button>
                    </div>
                  </form>

                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                    <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                      Extra Camp Volunteers List ({extraCampVolunteers.length})
                    </h3>
                    {extraCampVolunteers.length === 0 ? (
                      <p className="mt-3 text-base text-slate-600">
                        No extra volunteers added beyond the 50-student regular cap.
                      </p>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {extraCampVolunteers.map((v) => {
                          const perm = v.extraCertPermission || 'not_requested'
                          const canDownloadExtra =
                            perm === 'approved' &&
                            v.verificationStatus === 'verified' &&
                            Boolean(completedVerifiedCamp)
                          return (
                            <div
                              key={v._id}
                              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                            >
                              <div>
                                <p className="text-base font-bold text-[#0b2247]">
                                  {v.name} ({v.registerNumber})
                                </p>
                                <p className="text-sm text-slate-600">
                                  Cert No: <strong>{v.certificateSlNo || 'Pending Permission'}</strong>{' '}
                                  · {v.extraReason}
                                </p>
                                {v.extraMasterRemarks && (
                                  <p className="mt-1 text-xs font-bold text-emerald-700">
                                    Master Note: {v.extraMasterRemarks}
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-extrabold uppercase ${
                                    perm === 'approved'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : perm === 'requested'
                                        ? 'bg-blue-100 text-blue-900'
                                        : perm === 'rejected'
                                          ? 'bg-red-100 text-red-800'
                                          : 'bg-amber-100 text-amber-900'
                                  }`}
                                >
                                  {perm === 'approved'
                                    ? 'Master Permitted'
                                    : perm === 'requested'
                                      ? 'Requested — Awaiting Master'
                                      : perm === 'rejected'
                                        ? 'Permission Rejected'
                                        : 'Request Not Sent'}
                                </span>
                                {canDownloadExtra ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      downloadWithAuth(
                                        `/api/units/${unitCode}/certificates.pdf?volunteerId=${v._id}`,
                                      )
                                    }
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2247] px-4 py-2 text-sm font-bold text-white hover:bg-[#b91c1c]"
                                  >
                                    <Award size={14} /> Certificate PDF
                                  </button>
                                ) : perm === 'approved' && v.verificationStatus === 'verified' ? (
                                  <span className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900">
                                    Unlocks After Camp
                                  </span>
                                ) : null}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SPECIAL CAMP (MIN 7 DAYS + STYLED FILE PICKER) */}
            {tab === 'camp' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={submitCamp}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                      Submit Special Camp (Min 7 Days)
                    </h2>
                    <a
                      href="/templates/special-camp-proposal-template.docx"
                      download
                      className="text-sm font-bold text-[#b91c1c] underline"
                    >
                      Download Blank Proforma (.docx)
                    </a>
                  </div>

                  <div
                    className={`mt-3 rounded-xl px-4 py-3 text-sm font-bold ${
                      campDurationDays >= 7
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-red-50 text-red-800'
                    }`}
                  >
                    Camp Duration: {campDurationDays} Day{campDurationDays === 1 ? '' : 's'}{' '}
                    {campDurationDays >= 7
                      ? '✓ Meets minimum 7-day NSS Special Camp requirement'
                      : '✕ Must be minimum 7 days'}
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="text-sm font-bold text-slate-700">Camp Theme *</label>
                      <input
                        required
                        value={campForm.theme}
                        onChange={(e) => setCampForm({ ...campForm, theme: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">Camp Place (Adopted Village) *</label>
                      <input
                        required
                        value={campForm.adoptedVillage}
                        onChange={(e) =>
                          setCampForm({ ...campForm, adoptedVillage: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">Panchayat Union</label>
                      <input
                        value={campForm.panchayatUnion}
                        onChange={(e) =>
                          setCampForm({ ...campForm, panchayatUnion: e.target.value })
                        }
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">From Date *</label>
                      <input
                        type="date"
                        required
                        value={campForm.startDate}
                        onChange={(e) => setCampForm({ ...campForm, startDate: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">To Date (Min 7 days) *</label>
                      <input
                        type="date"
                        required
                        value={campForm.endDate}
                        onChange={(e) => setCampForm({ ...campForm, endDate: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-sm font-bold text-slate-700">
                        Attach Signed Camp Proposal (Optional)
                      </label>
                      <FilePickerButton
                        label="Choose Proposal File"
                        files={campProposalFiles}
                        onChange={setCampProposalFiles}
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={campDurationDays < 7}
                    className="mt-5 w-full rounded-xl bg-[#b91c1c] py-3.5 text-base font-bold text-white hover:bg-[#991b1b] disabled:opacity-45"
                  >
                    Submit Special Camp for Master Verification
                  </button>
                </form>

                <div className="space-y-4 lg:col-span-6">
                  {camps.map((c) => (
                    <article key={c._id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#b45309]">
                          {c.startDate} to {c.endDate} ({c.durationDays} days) · {c.plannedCampers} Campers
                        </span>
                        <StatusPill status={c.status} />
                      </div>
                      <h3 className="mt-2 font-serif text-2xl font-bold text-[#0b2247]">
                        {c.adoptedVillage}
                      </h3>
                      <p className="text-sm font-semibold text-[#b91c1c]">{c.theme}</p>
                      {c.masterRemarks && (
                        <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm font-medium text-[#0b2247]">
                          <strong>Master Note:</strong> {c.masterRemarks}
                        </p>
                      )}
                      {c.status === 'verified' &&
                        (c.endDate <= todayIso ? (
                          <button
                            type="button"
                            onClick={() => downloadWithAuth(`/api/units/${unitCode}/certificates.pdf`)}
                            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c]"
                          >
                            <CheckCircle2 size={16} /> Download All Camp Certificates (PDF)
                          </button>
                        ) : (
                          <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2 text-sm font-bold text-amber-900">
                            Verified — Certificates unlock after camp ends on {c.endDate}
                          </p>
                        ))}
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: ACTIVITIES & EVENT REPORTS (STYLED FILE PICKERS!) */}
            {tab === 'activities' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={submitActivity}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-5"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                    Submit Event Completion Report
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Enter activity metrics and choose your signed event form & photos.
                  </p>
                  <div className="mt-4 space-y-4">
                    <input
                      required
                      placeholder="Event Title (e.g., Voluntary Blood Donation Camp)"
                      value={actForm.title}
                      onChange={(e) => setActForm({ ...actForm, title: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <select
                        value={actForm.category}
                        onChange={(e) => setActForm({ ...actForm, category: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      >
                        {ACTIVITY_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={actForm.eventDate}
                        onChange={(e) => setActForm({ ...actForm, eventDate: e.target.value })}
                        className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <input
                      placeholder="Venue / Location"
                      value={actForm.location}
                      onChange={(e) => setActForm({ ...actForm, location: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-sm font-bold text-slate-700">Volunteers</label>
                        <input
                          type="number"
                          value={actForm.participantsCount}
                          onChange={(e) =>
                            setActForm({ ...actForm, participantsCount: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-bold text-slate-700">Beneficiaries</label>
                        <input
                          type="number"
                          value={actForm.beneficiariesCount}
                          onChange={(e) =>
                            setActForm({ ...actForm, beneficiariesCount: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                        />
                      </div>
                    </div>
                    {actForm.category === 'Blood Donation' && (
                      <div>
                        <label className="text-sm font-bold text-[#b91c1c]">Blood Units Collected</label>
                        <input
                          type="number"
                          value={actForm.bloodUnitsCollected}
                          onChange={(e) =>
                            setActForm({ ...actForm, bloodUnitsCollected: Number(e.target.value) })
                          }
                          className="mt-1 w-full rounded-xl border border-[#b91c1c]/40 px-3.5 py-2.5 text-base font-bold"
                        />
                      </div>
                    )}
                    <textarea
                      rows={3}
                      placeholder="Event summary & outcomes..."
                      value={actForm.description}
                      onChange={(e) => setActForm({ ...actForm, description: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <div>
                      <label className="mb-1.5 block text-sm font-bold text-[#0b2247]">
                        Upload Filled Event Report Form (PDF/DOCX):
                      </label>
                      <FilePickerButton
                        label="Choose Event Report Form"
                        accept=".pdf,.doc,.docx"
                        files={actFormFiles}
                        onChange={setActFormFiles}
                        variant="navy"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-bold text-[#0b2247]">
                        Upload Event Photos:
                      </label>
                      <FilePickerButton
                        label="Choose Event Photos"
                        accept="image/*"
                        multiple
                        files={actPhotos}
                        onChange={setActPhotos}
                        variant="gold"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#b91c1c] py-3.5 text-base font-bold text-white hover:bg-[#991b1b]"
                    >
                      Submit Event Report
                    </button>
                  </div>
                </form>

                <div className="space-y-4 lg:col-span-7">
                  {activities.map((a) => (
                    <article key={a._id} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="rounded-full bg-slate-100 px-3.5 py-1 text-sm font-bold text-[#0b2247]">
                          {a.category} · {a.eventDate}
                        </span>
                        <StatusPill status={a.status} />
                      </div>
                      <h3 className="mt-2 font-serif text-2xl font-bold text-[#0b2247]">{a.title}</h3>
                      <p className="mt-1 text-base text-slate-600">{a.description}</p>
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-sm font-bold">
                        <span className="text-[#b91c1c]">
                          {a.participantsCount} Participants
                          {a.bloodUnitsCollected > 0 ? ` · ${a.bloodUnitsCollected} Blood Units` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            downloadWithAuth(`/api/units/${unitCode}/activities/${a._id}/report.pdf`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0b2247] px-4 py-2 text-white hover:bg-[#b91c1c]"
                        >
                          <Download size={14} /> Download Report PDF
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: UC REPORTS & OFFICIAL DOCUMENTS */}
            {tab === 'documents' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <form
                  onSubmit={submitDocument}
                  className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-5"
                >
                  <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                    Upload Signed Forms & UC Reports
                  </h2>
                  <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-sm">
                    <p className="font-bold text-[#0b2247]">Download Official Blank Templates:</p>
                    <div className="mt-2 flex flex-wrap gap-3">
                      <a href="/templates/nss-uc-report-template.pdf" download className="font-bold text-[#b91c1c] underline">
                        UC Report (.pdf)
                      </a>
                      <a href="/templates/stamped-receipt-template.docx" download className="font-bold text-[#b91c1c] underline">
                        Stamped Receipt (.docx)
                      </a>
                      <a href="/templates/unit-enrollment-data-sheet-template.docx" download className="font-bold text-[#b91c1c] underline">
                        Enrollment Sheet (.docx)
                      </a>
                    </div>
                  </div>
                  <div className="mt-4 space-y-4">
                    <select
                      value={docForm.docType}
                      onChange={(e) => setDocForm({ ...docForm, docType: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    >
                      <option value="uc_regular">Regular NSS UC & Accounts Report</option>
                      <option value="uc_special_camp">Special Camp UC Report</option>
                      <option value="stamped_receipt">PFMS Grant Stamped Receipt</option>
                      <option value="enrollment_sheet">Unit Enrollment Data Sheet</option>
                      <option value="volunteer_list">Signed Volunteer Roster</option>
                      <option value="other">Other Official Document</option>
                    </select>
                    <input
                      placeholder="Document Title"
                      value={docForm.title}
                      onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <input
                      type="number"
                      placeholder="Grant Amount Rs. (if UC / Receipt)"
                      value={docForm.amountRs}
                      onChange={(e) => setDocForm({ ...docForm, amountRs: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <textarea
                      rows={2}
                      placeholder="Notes for Master Coordinator..."
                      value={docForm.notes}
                      onChange={(e) => setDocForm({ ...docForm, notes: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                    />
                    <FilePickerButton
                      label="Choose Signed Document"
                      files={docFiles}
                      onChange={setDocFiles}
                      required
                    />
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#b91c1c] py-3.5 text-base font-bold text-white hover:bg-[#991b1b]"
                    >
                      Upload Document for Verification
                    </button>
                  </div>
                </form>

                <div className="space-y-3 lg:col-span-7">
                  {documents.map((doc) => (
                    <article
                      key={doc._id}
                      className="flex flex-col justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-6 shadow-md sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <FileText size={18} className="text-[#b91c1c]" />
                          <span className="text-sm font-bold uppercase text-slate-600">
                            {doc.docType.replace('_', ' ')}
                          </span>
                          <StatusPill status={doc.status} />
                        </div>
                        <h3 className="mt-1 font-serif text-xl font-bold text-[#0b2247]">
                          {doc.title}
                        </h3>
                        {doc.masterRemarks && (
                          <p className="mt-1 text-sm text-[#b91c1c]">
                            Master Note: {doc.masterRemarks}
                          </p>
                        )}
                      </div>
                      <a
                        href={doc.fileUrl}
                        download={doc.fileName}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#0b2247] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c]"
                      >
                        <Download size={14} /> Download File
                      </a>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 6: UNIT PROFILE */}
            {tab === 'profile' && unit && (
              <form onSubmit={saveProfile} className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-7">
                  <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                    College, PO & Bank Information
                  </h2>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-bold text-slate-700">Programme Officer Name</label>
                      <input
                        value={unit.poName}
                        onChange={(e) => setUnit({ ...unit, poName: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">PO Mobile Contact</label>
                      <input
                        value={unit.poPhone || ''}
                        onChange={(e) => setUnit({ ...unit, poPhone: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">ETI Training Status</label>
                      <select
                        value={unit.poTrained}
                        onChange={(e) => setUnit({ ...unit, poTrained: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      >
                        <option value="Trained">Trained</option>
                        <option value="Untrained">Untrained</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm font-bold text-slate-700">Principal / Dean Name</label>
                      <input
                        value={unit.principalName || ''}
                        onChange={(e) => setUnit({ ...unit, principalName: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm font-bold text-slate-700">Adopted Village / Slum</label>
                      <input
                        value={unit.adoptedVillage}
                        onChange={(e) => setUnit({ ...unit, adoptedVillage: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="text-sm font-bold text-slate-700">Institution Address</label>
                      <input
                        value={unit.address || ''}
                        onChange={(e) => setUnit({ ...unit, address: e.target.value })}
                        className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-5">
                  <div className="rounded-3xl bg-slate-100 p-6">
                    <h3 className="font-serif text-xl font-bold text-[#0b2247]">
                      PFMS & ZBSA Account Reference
                    </h3>
                    <dl className="mt-3 space-y-2 text-base">
                      <div className="flex justify-between">
                        <dt className="font-semibold">PFMS Agency Code:</dt>
                        <dd className="font-bold">{unit.pfmsCode || 'Pending'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="font-semibold">ZBSA Account:</dt>
                        <dd className="font-bold">{unit.zbsaAccount || 'N/A'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="font-semibold">IFSC Code:</dt>
                        <dd className="font-bold">{unit.ifscCode || 'N/A'}</dd>
                      </div>
                      <div className="flex justify-between">
                        <dt className="font-semibold">Grant Received:</dt>
                        <dd className="font-bold text-[#b91c1c]">₹{unit.grantReceived || 17750}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                    <h3 className="font-serif text-xl font-bold text-[#0b2247]">
                      Annual Enrollment Counts
                    </h3>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <label className="font-bold text-slate-700">Total Enrolled</label>
                        <input
                          type="number"
                          value={unit.enrolledTotal}
                          onChange={(e) => setUnit({ ...unit, enrolledTotal: Number(e.target.value) })}
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-bold"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700">Camp Strength</label>
                        <input
                          type="number"
                          value={unit.campStrength || 50}
                          onChange={(e) => setUnit({ ...unit, campStrength: Number(e.target.value) })}
                          className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base font-bold"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="mt-5 w-full rounded-xl bg-[#0b2247] py-3 text-base font-bold text-white hover:bg-[#b91c1c]"
                    >
                      Save Unit Details
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
