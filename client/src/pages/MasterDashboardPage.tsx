import {
  ArrowLeft,
  Award,
  Building2,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Search,
  Tent,
  Users,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { MasterCmsEditor } from '../components/master/MasterCmsEditor'
import { usePortal } from '../context/PortalContext'
import { apiRequest, downloadWithAuth, getStoredToken } from '../lib/api'
import type {
  ActivityReport,
  DocumentSubmission,
  NssUnit,
  SpecialCamp,
  VerificationMessage,
  Volunteer,
} from '../types/portal'

type MasterTab = 'analytics' | 'units' | 'messages' | 'camps' | 'documents' | 'cms'

interface OverviewStats {
  totalUnits: number
  totalColleges: number
  verifiedUnits: number
  pendingUnits: number
  pendingCamps: number
  verifiedCamps: number
  pendingActivities: number
  verifiedActivities: number
  pendingDocuments: number
  pendingMessages: number
  verifiedCertificatesReady: number
  bloodDonationEvents: number
  bloodUnitsTotal: number
  bloodParticipantsTotal: number
}

interface SearchSummary {
  totalEvents: number
  uniqueColleges: number
  uniqueUnits: number
  totalParticipants: number
  totalBeneficiaries: number
  totalBloodUnits: number
  totalSaplings: number
}

const REGIONS = ['ALL', 'Chennai', 'Coimbatore', 'Tiruchirappalli', 'Tirunelveli', 'Madurai']

export function MasterDashboardPage() {
  const { user, authLoading, logout } = usePortal()
  const navigate = useNavigate()
  const [tab, setTab] = useState<MasterTab>('units')
  const [overview, setOverview] = useState<OverviewStats | null>(null)
  const [toast, setToast] = useState('')

  // Smart Search & Consolidated Auto-Report State
  const [actQuery, setActQuery] = useState('blood donated')
  const [actRegion, setActRegion] = useState('ALL')
  const [actCategory, setActCategory] = useState('ALL')
  const [actStatus, setActStatus] = useState('ALL')
  const [actSortBy, setActSortBy] = useState('eventDate')
  const [actSortOrder, setActSortOrder] = useState<'asc' | 'desc'>('desc')
  const [searchResults, setSearchResults] = useState<ActivityReport[]>([])
  const [searchSummary, setSearchSummary] = useState<SearchSummary | null>(null)

  // Enriched 400 Units Directory
  const [unitRegion, setUnitRegion] = useState('ALL')
  const [unitStatus, setUnitStatus] = useState('ALL')
  const [unitSearch, setUnitSearch] = useState('')
  const [unitSortBy, setUnitSortBy] = useState('unitCode')
  const [unitSortOrder, setUnitSortOrder] = useState<'asc' | 'desc'>('asc')
  const [unitPage, setUnitPage] = useState(1)
  const [unitsList, setUnitsList] = useState<NssUnit[]>([])
  const [unitsTotal, setUnitsTotal] = useState(0)

  // Full Unit Deep-Dive Inspection View (NOT a cramped modal!)
  const [selectedUnitDetail, setSelectedUnitDetail] = useState<{
    unit: NssUnit
    volunteers: Volunteer[]
    camps: SpecialCamp[]
    activities: ActivityReport[]
    documents: DocumentSubmission[]
    messages: VerificationMessage[]
  } | null>(null)
  const [masterReplyText, setMasterReplyText] = useState('')

  // Messages, Camps, Documents
  const [messages, setMessages] = useState<VerificationMessage[]>([])
  const [camps, setCamps] = useState<SpecialCamp[]>([])
  const [documents, setDocuments] = useState<DocumentSubmission[]>([])

  // Master Preview Modal State
  const [previewModal, setPreviewModal] = useState<{
    title: string
    subtitle?: string
    kind: 'certificate' | 'report' | 'pdf' | 'image' | 'webpage' | 'file'
    url: string
    downloadUrl?: string
    certUnit?: NssUnit
    certVolunteers?: Volunteer[]
    certIndex?: number
    reportData?: {
      query: string
      summary: SearchSummary | null
      rows: ActivityReport[]
    }
  } | null>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(''), 4500)
  }

  const closePreview = () => {
    if (previewModal?.url.startsWith('blob:')) {
      URL.revokeObjectURL(previewModal.url)
    }
    setPreviewModal(null)
  }

  const openCertificatePreview = (
    unitObj: NssUnit,
    vols: Volunteer[],
    downloadPath?: string,
    subtitle?: string,
  ) => {
    setPreviewModal({
      title: `Certificate Specimen Preview — ${vols.length === 1 ? vols[0].name : `Unit ${unitObj.unitCode} (${vols.length} Campers)`}`,
      subtitle:
        subtitle ||
        `${unitObj.collegeName} · Official Anna University NSS Certificate Format`,
      kind: 'certificate',
      url: '',
      downloadUrl: downloadPath,
      certUnit: unitObj,
      certVolunteers: vols,
      certIndex: 0,
    })
  }

  const openAuthedPreview = async (
    title: string,
    apiPath: string,
    downloadPath?: string,
    subtitle?: string,
  ) => {
    setPreviewLoading(true)
    try {
      const token = getStoredToken()
      const res = await fetch(apiPath, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
      if (!res.ok) {
        let msg = `Unable to load preview (${res.status})`
        try {
          const err = (await res.json()) as { error?: string }
          if (err.error) msg = err.error
        } catch {
          /* ignore */
        }
        notify(msg)
        return
      }
      const blob = await res.blob()
      const blobUrl = URL.createObjectURL(blob)
      setPreviewModal({
        title,
        subtitle,
        kind: blob.type.startsWith('image/') ? 'image' : 'pdf',
        url: blobUrl,
        downloadUrl: downloadPath || apiPath,
      })
    } finally {
      setPreviewLoading(false)
    }
  }

  const openStaticFilePreview = (title: string, fileUrl: string, subtitle?: string) => {
    const lower = fileUrl.toLowerCase()
    const kind: 'pdf' | 'image' | 'file' = lower.endsWith('.pdf')
      ? 'pdf'
      : /\.(png|jpe?g|webp|gif)$/.test(lower)
        ? 'image'
        : 'file'
    setPreviewModal({
      title,
      subtitle,
      kind,
      url: fileUrl,
      downloadUrl: fileUrl,
    })
  }

  const loadOverview = useCallback(async () => {
    const data = await apiRequest<OverviewStats>('/api/master/overview')
    setOverview(data)
  }, [])

  const runActivitySearch = useCallback(async () => {
    const params = new URLSearchParams({
      q: actQuery,
      region: actRegion,
      category: actCategory,
      status: actStatus,
      sortBy: actSortBy,
      sortOrder: actSortOrder,
    })
    const res = await apiRequest<{ items: ActivityReport[]; summary: SearchSummary }>(
      `/api/master/activities/search?${params.toString()}`,
    )
    setSearchResults(res.items)
    setSearchSummary(res.summary)
  }, [actQuery, actRegion, actCategory, actStatus, actSortBy, actSortOrder])

  const loadUnits = useCallback(async () => {
    const params = new URLSearchParams({
      region: unitRegion,
      status: unitStatus,
      search: unitSearch,
      sortBy: unitSortBy,
      sortOrder: unitSortOrder,
      page: String(unitPage),
      limit: '18',
    })
    const res = await apiRequest<{ items: NssUnit[]; total: number }>(
      `/api/master/units?${params.toString()}`,
    )
    setUnitsList(res.items)
    setUnitsTotal(res.total)
  }, [unitRegion, unitStatus, unitSearch, unitSortBy, unitSortOrder, unitPage])

  const loadQueues = useCallback(async () => {
    const [mRes, cRes, dRes] = await Promise.all([
      apiRequest<VerificationMessage[]>('/api/master/messages'),
      apiRequest<SpecialCamp[]>('/api/master/camps'),
      apiRequest<DocumentSubmission[]>('/api/master/documents'),
    ])
    setMessages(mRes)
    setCamps(cRes)
    setDocuments(dRes)
  }, [])

  useEffect(() => {
    if (user?.role === 'master') {
      void loadOverview()
      void runActivitySearch()
      void loadUnits()
      void loadQueues()
    }
  }, [user, loadOverview, runActivitySearch, loadUnits, loadQueues])

  if (!authLoading && (!user || user.role !== 'master')) {
    return <Navigate to="/login" replace />
  }

  const openUnitDeepDive = async (unitCode: string) => {
    const data = await apiRequest<{
      unit: NssUnit
      volunteers: Volunteer[]
      camps: SpecialCamp[]
      activities: ActivityReport[]
      documents: DocumentSubmission[]
      messages: VerificationMessage[]
    }>(`/api/units/${unitCode}`)
    setSelectedUnitDetail(data)
    setMasterReplyText('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const verifyUnitAndAllStudents = async (
    unitCode: string,
    status: 'verified' | 'changes_requested',
  ) => {
    const remarks =
      masterReplyText.trim() ||
      (status === 'verified'
        ? 'All unit details & camp volunteers verified by Master NSS Coordinator.'
        : 'Please review and update missing camp/volunteer records.')
    await apiRequest(`/api/master/verify/unit/${unitCode}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, remarks, verifyVolunteersToo: true }),
    })
    await Promise.all([loadUnits(), loadOverview(), loadQueues()])
    if (selectedUnitDetail?.unit.unitCode === unitCode) {
      await openUnitDeepDive(unitCode)
    }
    notify(`Unit ${unitCode} & all student certificates ${status.toUpperCase()}!`)
  }

  const verifySingleStudent = async (
    volId: string,
    status: 'verified' | 'changes_requested',
    unitCode: string,
  ) => {
    try {
      await apiRequest(`/api/master/verify/volunteer/${volId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      await Promise.all([openUnitDeepDive(unitCode), loadOverview(), loadQueues()])
      notify(`Student status updated to ${status}.`)
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to verify volunteer')
    }
  }

  const verifyExtraStudentsPermission = async (
    unitCode: string,
    status: 'verified' | 'changes_requested',
  ) => {
    try {
      const remarks =
        masterReplyText.trim() ||
        (status === 'verified'
          ? 'Extra camp student certificate permission verified & granted by Master Coordinator.'
          : 'Extra student request returned for PO justification.')
      await apiRequest(`/api/master/verify/extra-students/${unitCode}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, remarks }),
      })
      await Promise.all([loadQueues(), loadUnits(), loadOverview()])
      if (selectedUnitDetail?.unit.unitCode === unitCode) {
        await openUnitDeepDive(unitCode)
      }
      notify(
        status === 'verified'
          ? `Master permission GRANTED for Unit ${unitCode} Extra student certificates!`
          : `Extra permission request returned to Unit ${unitCode}.`,
      )
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to grant extra permission')
    }
  }

  const resolveMessage = async (
    msgId: string,
    status: 'verified' | 'changes_requested',
  ) => {
    await apiRequest(`/api/master/messages/${msgId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        masterReply:
          status === 'verified'
            ? 'Verified by Master Coordinator. All unit certificates unlocked for PO download!'
            : 'Please revise camp/student records and re-send request.',
      }),
    })
    await Promise.all([loadQueues(), loadUnits(), loadOverview()])
    notify(
      status === 'verified'
        ? 'Verification approved! All unit students verified & certificates unlocked.'
        : 'Revision requested.',
    )
  }

  const verifyCamp = async (id: string, status: 'verified' | 'changes_requested') => {
    await apiRequest(`/api/master/verify/camp/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        remarks:
          status === 'verified'
            ? 'Special Camp verified! Certificates unlocked for PO & Master download.'
            : 'Please revise camp dates / adopted village details.',
      }),
    })
    await Promise.all([loadQueues(), loadOverview(), loadUnits()])
    notify(
      status === 'verified'
        ? 'Special Camp verified & volunteer certificates unlocked!'
        : 'Revision requested on Special Camp.',
    )
  }

  const verifyActivity = async (
    id: string,
    status: 'verified' | 'changes_requested',
    isFeaturedPublic?: boolean,
  ) => {
    await apiRequest(`/api/master/verify/activity/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        isFeaturedPublic: isFeaturedPublic ?? status === 'verified',
      }),
    })
    await Promise.all([runActivitySearch(), loadOverview()])
    notify(`Activity updated (${status}).`)
  }

  const verifyDocument = async (id: string, status: 'verified' | 'changes_requested') => {
    await apiRequest(`/api/master/verify/document/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        remarks: status === 'verified' ? 'Document verified by Master Cell.' : 'Resubmit clear copy.',
      }),
    })
    await Promise.all([loadQueues(), loadOverview()])
    notify(`Document marked ${status}.`)
  }

  const currentSearchParams = new URLSearchParams({
    q: actQuery,
    region: actRegion,
    category: actCategory,
    status: actStatus,
    sortBy: actSortBy,
    sortOrder: actSortOrder,
  }).toString()

  const todayIso = new Date().toISOString().slice(0, 10)
  const selectedCampCompleted = Boolean(
    selectedUnitDetail?.camps.some(
      (c) => c.status === 'verified' && Boolean(c.endDate) && c.endDate <= todayIso,
    ),
  )

  return (
    <div className="min-h-screen bg-[#fcfbf7] py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Master Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-[#0b2247] to-[#133468] p-7 text-white shadow-xl">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-4 py-1 text-xs font-extrabold text-[#0b2247]">
                MASTER COORDINATOR CONSOLE · TAMIL NADU
              </span>
              <h1 className="mt-2.5 font-serif text-3xl font-extrabold sm:text-4xl">
                Anna University State NSS Command Center
              </h1>
              <p className="mt-1.5 text-base text-slate-200">
                Inspect every unit, PO contact, camp place, regular/extra students, preview records &amp;
                certificates, generate blood donation reports &amp; edit the public site.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur-sm">
                <p className="font-serif text-2xl font-extrabold text-[#fbbf24]">
                  {overview?.verifiedUnits || 0}/{overview?.totalUnits || 400}
                </p>
                <p className="text-xs font-bold uppercase text-slate-200">Verified Units</p>
              </div>
              <div className="rounded-2xl bg-white/10 px-5 py-3 text-center backdrop-blur-sm">
                <p className="font-serif text-2xl font-extrabold text-[#fbbf24]">
                  {overview?.pendingMessages || 0}
                </p>
                <p className="text-xs font-bold uppercase text-slate-200">PO Requests</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPreviewModal({
                    title: 'Live Public Website Preview',
                    subtitle: 'Inspecting rendered public portal at /',
                    kind: 'webpage',
                    url: '/',
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-3 text-sm font-bold text-white hover:bg-white/25"
              >
                <Eye size={16} /> Preview Public Site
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

        {(toast || previewLoading) && (
          <div className="mt-4 rounded-2xl border border-emerald-300 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-900 shadow-sm">
            {previewLoading ? 'Loading document preview...' : toast}
          </div>
        )}

        {/* IF INSPECTING A SPECIFIC UNIT: FULL-PAGE DEEP-DIVE VIEW */}
        {selectedUnitDetail ? (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
              <button
                type="button"
                onClick={() => setSelectedUnitDetail(null)}
                className="inline-flex items-center gap-2 rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c]"
              >
                <ArrowLeft size={16} /> Back to All 400 Units
              </button>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    void openAuthedPreview(
                      `Unit ${selectedUnitDetail.unit.unitCode} — Official Record Dossier`,
                      `/api/units/${selectedUnitDetail.unit.unitCode}/dossier.pdf`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                >
                  <Eye size={15} /> Preview Dossier
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadWithAuth(`/api/units/${selectedUnitDetail.unit.unitCode}/dossier.pdf`)
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                >
                  <Download size={15} /> Save Dossier PDF
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadWithAuth(
                      `/api/master/units/${selectedUnitDetail.unit.unitCode}/camp-students.xlsx`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                >
                  <FileSpreadsheet size={15} /> Camp Students (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadWithAuth(
                      `/api/master/units/${selectedUnitDetail.unit.unitCode}/camp-students.pdf`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#b91c1c] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b]"
                >
                  <Download size={15} /> Camp Students (PDF)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const campVols = selectedUnitDetail.volunteers.filter(
                      (v) => v.attendedSpecialCamp,
                    )
                    openCertificatePreview(
                      selectedUnitDetail.unit,
                      campVols.length > 0 ? campVols : selectedUnitDetail.volunteers,
                      selectedCampCompleted
                        ? `/api/units/${selectedUnitDetail.unit.unitCode}/certificates.pdf`
                        : undefined,
                      selectedCampCompleted
                        ? 'Camp completed & verified — ready for PO & Master download'
                        : 'Master Pre-Verification Certificate Preview (PO download stays locked until camp ends)',
                    )
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0b2247] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133468]"
                >
                  <Eye size={15} /> Preview Certificates
                </button>
                <button
                  type="button"
                  disabled={!selectedCampCompleted}
                  title={
                    selectedCampCompleted
                      ? 'Download completed camp certificates PDF'
                      : 'PO/final certificate download unlocks only after verified camp completes'
                  }
                  onClick={() =>
                    downloadWithAuth(
                      `/api/units/${selectedUnitDetail.unit.unitCode}/certificates.pdf`,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#f59e0b] px-5 py-2.5 text-sm font-bold text-[#0b2247] shadow hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Award size={16} />{' '}
                  {selectedCampCompleted ? 'Download Unit Certificates PDF' : 'Locked Until Camp Ends'}
                </button>
              </div>
            </div>

            {/* Full Unit & PO & Camp & Bank Breakdown */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-md lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#b91c1c] px-3.5 py-1 text-xs font-bold text-white">
                    Unit {selectedUnitDetail.unit.unitCode}
                  </span>
                  <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                    TNEA: {selectedUnitDetail.unit.tneaCode}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold uppercase text-emerald-800">
                    {selectedUnitDetail.unit.verificationStatus}
                  </span>
                </div>
                <h2 className="mt-3 font-serif text-2xl font-bold text-[#0b2247]">
                  {selectedUnitDetail.unit.displayUnitName}
                </h2>
                <p className="mt-1 text-sm font-bold text-[#b91c1c]">
                  {selectedUnitDetail.unit.region} Region · {selectedUnitDetail.unit.district} ·{' '}
                  {selectedUnitDetail.unit.address}
                </p>

                <div className="mt-5 grid gap-4 rounded-2xl bg-slate-50 p-5 text-sm sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase text-[#b91c1c]">Programme Officer</p>
                    <p className="mt-1 text-base font-bold text-[#0b2247]">
                      {selectedUnitDetail.unit.poName} ({selectedUnitDetail.unit.poTrained})
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-slate-700">
                      <Phone size={14} /> {selectedUnitDetail.unit.poPhone}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1.5 text-slate-700">
                      <Mail size={14} /> {selectedUnitDetail.unit.poEmail}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-[#b91c1c]">
                      Camp Place & Principal
                    </p>
                    <p className="mt-1 text-base font-bold text-[#0b2247]">
                      {selectedUnitDetail.camps[0]?.adoptedVillage ||
                        selectedUnitDetail.unit.adoptedVillage}
                    </p>
                    <p className="mt-1 text-slate-700">
                      Dates:{' '}
                      {selectedUnitDetail.camps[0]
                        ? `${selectedUnitDetail.camps[0].startDate} to ${selectedUnitDetail.camps[0].endDate}`
                        : 'Not scheduled'}
                    </p>
                    <p className="mt-0.5 text-slate-700">
                      Principal: {selectedUnitDetail.unit.principalName}
                    </p>
                  </div>
                </div>
              </div>

              {/* Master Batch Verification Box */}
              <div className="flex flex-col justify-between rounded-3xl bg-[#0b2247] p-7 text-white shadow-md lg:col-span-5">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#fbbf24]">
                    Verify Unit & All Student Certificates
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-200">
                    Regular Camp Students:{' '}
                    <strong>
                      {
                        selectedUnitDetail.volunteers.filter(
                          (v) => v.attendedSpecialCamp && v.campQuota !== 'extra',
                        ).length
                      }
                      /50
                    </strong>{' '}
                    · Extra Beyond 50:{' '}
                    <strong>
                      {
                        selectedUnitDetail.volunteers.filter(
                          (v) => v.attendedSpecialCamp && v.campQuota === 'extra',
                        ).length
                      }
                    </strong>
                  </p>
                  <textarea
                    rows={3}
                    value={masterReplyText}
                    onChange={(e) => setMasterReplyText(e.target.value)}
                    placeholder="Optional Master remarks / approval message to PO..."
                    className="mt-3 w-full rounded-xl border border-white/25 bg-white/10 p-3 text-sm text-white placeholder:text-white/60"
                  />
                </div>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void verifyUnitAndAllStudents(selectedUnitDetail.unit.unitCode, 'verified')
                    }
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 px-5 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <CheckCircle2 size={16} /> Verify All Students in Unit
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void verifyUnitAndAllStudents(
                        selectedUnitDetail.unit.unitCode,
                        'changes_requested',
                      )
                    }
                    className="rounded-full bg-[#b91c1c] px-5 py-3 text-sm font-bold text-white hover:bg-red-700"
                  >
                    Request Revision
                  </button>
                </div>
              </div>
            </div>

            {/* Dedicated Extra Students (>50) Certificate Permission Panel */}
            {selectedUnitDetail.volunteers.some((v) => v.campQuota === 'extra') && (
              <div className="flex flex-col justify-between gap-4 rounded-3xl border-2 border-[#b91c1c]/40 bg-amber-50 p-6 shadow-md lg:flex-row lg:items-center">
                <div>
                  <span className="rounded-full bg-[#b91c1c] px-3 py-1 text-xs font-extrabold uppercase text-white">
                    Extra Camp Students (&gt;50 Quota) Certificate Permission
                  </span>
                  <h3 className="mt-2 font-serif text-2xl font-bold text-[#0b2247]">
                    {
                      selectedUnitDetail.volunteers.filter((v) => v.campQuota === 'extra')
                        .length
                    }{' '}
                    Extra Camp Students ·{' '}
                    {
                      selectedUnitDetail.volunteers.filter(
                        (v) => v.campQuota === 'extra' && v.extraCertPermission === 'approved',
                      ).length
                    }{' '}
                    Permitted ·{' '}
                    {
                      selectedUnitDetail.volunteers.filter(
                        (v) => v.campQuota === 'extra' && v.extraCertPermission === 'requested',
                      ).length
                    }{' '}
                    PO Requests Pending
                  </h3>
                  <p className="mt-1 text-sm text-slate-700">
                    Extra campers cannot download certificates via regular unit approval. Verify the
                    PO&apos;s justification and grant explicit Master certificate permission below.
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      void verifyExtraStudentsPermission(
                        selectedUnitDetail.unit.unitCode,
                        'verified',
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white shadow hover:bg-emerald-800"
                  >
                    <CheckCircle2 size={16} /> Verify &amp; Grant Extra Permission
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void verifyExtraStudentsPermission(
                        selectedUnitDetail.unit.unitCode,
                        'changes_requested',
                      )
                    }
                    className="rounded-full bg-red-100 px-4 py-3 text-sm font-bold text-red-800 hover:bg-red-200"
                  >
                    Deny / Return Request
                  </button>
                </div>
              </div>
            )}

            {/* Complete Student Volunteers Roster inside Deep-Dive */}
            <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-7 shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                  Student Volunteers Details ({selectedUnitDetail.volunteers.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadWithAuth(
                        `/api/master/units/${selectedUnitDetail.unit.unitCode}/camp-students.xlsx`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                  >
                    <FileSpreadsheet size={14} /> Download Camp Attended List (.xlsx)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadWithAuth(
                        `/api/master/units/${selectedUnitDetail.unit.unitCode}/camp-students.pdf`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0b2247] px-4 py-2 text-xs font-bold text-white hover:bg-[#b91c1c]"
                  >
                    <Download size={14} /> Download Attendance PDF
                  </button>
                </div>
              </div>
              <table className="mt-4 w-full text-left text-base">
                <thead className="border-b border-slate-200 text-xs font-bold uppercase text-[#0b2247]">
                  <tr>
                    <th className="py-3 pr-3">S.No</th>
                    <th className="py-3 pr-3">Student & Reg No</th>
                    <th className="py-3 pr-3">Class / UMIS</th>
                    <th className="py-3 pr-3">Blood / Gender</th>
                    <th className="py-3 pr-3">Camp Quota</th>
                    <th className="py-3 pr-3">Status & Cert No.</th>
                    <th className="py-3 text-right">Verify / Certificate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedUnitDetail.volunteers.map((v, i) => (
                    <tr key={v._id}>
                      <td className="py-3.5 pr-3 font-bold">{i + 1}</td>
                      <td className="py-3.5 pr-3">
                        <p className="font-bold text-[#0b2247]">{v.name}</p>
                        <p className="text-sm text-slate-600">{v.registerNumber}</p>
                      </td>
                      <td className="py-3.5 pr-3 text-sm text-slate-700">
                        {v.yearOfStudy} {v.branch} · {v.umisNumber || 'N/A'}
                      </td>
                      <td className="py-3.5 pr-3 text-sm">
                        <strong className="text-[#b91c1c]">{v.bloodGroup}</strong> · {v.gender}/
                        {v.community}
                      </td>
                      <td className="py-3.5 pr-3 text-sm font-bold">
                        {v.campQuota === 'extra' ? (
                          <div className="space-y-1">
                            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-[#b91c1c]">
                              EXTRA ({v.extraReason || 'Beyond 50'})
                            </span>
                            <p className="text-[11px] font-extrabold uppercase text-[#0b2247]">
                              Perm: {(v.extraCertPermission || 'not_requested').replace('_', ' ')}
                            </p>
                          </div>
                        ) : (
                          'Regular (50 Cap)'
                        )}
                      </td>
                      <td className="py-3.5 pr-3 text-sm font-bold uppercase">
                        <span>{v.verificationStatus}</span>
                        {v.certificateSlNo && (
                          <p className="mt-0.5 font-mono text-xs text-emerald-700">
                            SL.NO: {v.certificateSlNo}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              openCertificatePreview(
                                selectedUnitDetail.unit,
                                [v],
                                v.verificationStatus === 'verified' &&
                                  selectedCampCompleted &&
                                  (v.campQuota !== 'extra' || v.extraCertPermission === 'approved')
                                  ? `/api/units/${selectedUnitDetail.unit.unitCode}/certificates.pdf?volunteerId=${v._id}`
                                  : undefined,
                                `SL.NO: ${v.certificateSlNo || '202600001 (Draft)'} · Unit ${selectedUnitDetail.unit.unitCode}`,
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0b2247] hover:bg-slate-200"
                          >
                            <Eye size={12} /> Preview Cert
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void verifySingleStudent(
                                v._id,
                                'verified',
                                selectedUnitDetail.unit.unitCode,
                              )
                            }
                            className="rounded-full bg-emerald-700 px-3.5 py-1.5 text-xs font-bold text-white"
                          >
                            {v.campQuota === 'extra' ? 'Grant Permission' : 'Verify'}
                          </button>
                          {v.verificationStatus === 'verified' &&
                            selectedCampCompleted &&
                            (v.campQuota !== 'extra' || v.extraCertPermission === 'approved') && (
                              <button
                                type="button"
                                onClick={() =>
                                  downloadWithAuth(
                                    `/api/units/${selectedUnitDetail.unit.unitCode}/certificates.pdf?volunteerId=${v._id}`,
                                  )
                                }
                                className="rounded-full bg-[#0b2247] px-3.5 py-1.5 text-xs font-bold text-white"
                              >
                                PDF
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Unit Camps & Submitted Documents Preview Inside Deep-Dive */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                <h3 className="font-serif text-xl font-bold text-[#0b2247]">
                  Special Camps Submitted ({selectedUnitDetail.camps.length})
                </h3>
                {selectedUnitDetail.camps.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">No Special Camp submitted yet.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {selectedUnitDetail.camps.map((c) => (
                      <div key={c._id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#0b2247]">{c.adoptedVillage}</span>
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold uppercase text-[#b91c1c]">
                            {c.status}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-slate-600">
                          {c.startDate} to {c.endDate} ({c.durationDays} days ·{' '}
                          {c.endDate <= todayIso ? 'Completed' : 'Upcoming / In Progress'})
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {c.proposalFileUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                openStaticFilePreview(
                                  `Camp Proposal — ${c.adoptedVillage}`,
                                  c.proposalFileUrl!,
                                  `${c.startDate} to ${c.endDate}`,
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#0b2247] shadow-sm"
                            >
                              <Eye size={12} /> Preview Proposal
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void verifyCamp(c._id, 'verified')}
                            className="rounded-full bg-emerald-700 px-3 py-1 text-xs font-bold text-white"
                          >
                            Verify Camp
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                <h3 className="font-serif text-xl font-bold text-[#0b2247]">
                  Uploaded Forms &amp; Reports ({selectedUnitDetail.documents.length})
                </h3>
                {selectedUnitDetail.documents.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">No UC/receipt documents uploaded yet.</p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {selectedUnitDetail.documents.map((d) => (
                      <div key={d._id} className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#0b2247]">{d.title}</p>
                          <p className="text-xs text-slate-600">{d.fileName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openStaticFilePreview(d.title, d.fileUrl, d.fileName)}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0b2247] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          <Eye size={12} /> Preview
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <div className="mt-6 flex flex-wrap gap-2 rounded-3xl border border-slate-200 bg-white p-2.5 shadow-sm">
              {[
                { id: 'units', label: `All 400 Units (${overview?.totalUnits || 400})`, icon: Building2 },
                { id: 'messages', label: `PO Verification Inbox (${overview?.pendingMessages || 0})`, icon: MessageSquare },
                { id: 'analytics', label: 'Smart Search & Blood Reports', icon: Search },
                { id: 'camps', label: `Special Camps (${overview?.pendingCamps || 0} Pending)`, icon: Tent },
                { id: 'documents', label: `UC & Forms (${overview?.pendingDocuments || 0} Pending)`, icon: FileText },
                { id: 'cms', label: 'Public Page No-Code CMS', icon: LayoutDashboard },
              ].map((item) => {
                const Icon = item.icon
                const active = tab === item.id
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as MasterTab)}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                      active
                        ? 'bg-[#0b2247] text-white shadow'
                        : 'text-[#0b2247] hover:bg-slate-100'
                    }`}
                  >
                    <Icon size={16} /> {item.label}
                  </button>
                )
              })}
            </div>

            {/* TAB 1: ENRICHED 400 UNITS CARDS + DEEP-DIVE CLICK */}
            {tab === 'units' && (
              <div className="mt-6 space-y-6">
                <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-md sm:grid-cols-2 lg:grid-cols-6">
                  <div className="relative lg:col-span-2">
                    <Search size={17} className="absolute top-3.5 left-3.5 text-[#0b2247]" />
                    <input
                      value={unitSearch}
                      onChange={(e) => {
                        setUnitSearch(e.target.value)
                        setUnitPage(1)
                      }}
                      placeholder="Search college, unit code, district, PO..."
                      className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-10 text-base"
                    />
                  </div>
                  <select
                    value={unitRegion}
                    onChange={(e) => {
                      setUnitRegion(e.target.value)
                      setUnitPage(1)
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>{r === 'ALL' ? 'All 5 Regions' : r}</option>
                    ))}
                  </select>
                  <select
                    value={unitStatus}
                    onChange={(e) => {
                      setUnitStatus(e.target.value)
                      setUnitPage(1)
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="verified">Verified</option>
                    <option value="pending">Pending</option>
                    <option value="changes_requested">Needs Revision</option>
                  </select>
                  <select
                    value={unitSortBy}
                    onChange={(e) => setUnitSortBy(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                  >
                    <option value="unitCode">Sort: Unit Code</option>
                    <option value="collegeName">Sort: College Name</option>
                    <option value="district">Sort: District</option>
                    <option value="region">Sort: Region</option>
                    <option value="enrolledTotal">Sort: Volunteers</option>
                  </select>
                  <select
                    value={unitSortOrder}
                    onChange={(e) => setUnitSortOrder(e.target.value as 'asc' | 'desc')}
                    className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                  >
                    <option value="asc">Ascending</option>
                    <option value="desc">Descending</option>
                  </select>
                </div>

                {/* Rich Unit Cards Grid (PO, Contact, Volunteers, Camp Place -> Click to go inside!) */}
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {unitsList.map((u) => (
                    <article
                      key={u.unitCode}
                      onClick={() => void openUnitDeepDive(u.unitCode)}
                      className="kinetic-card cursor-pointer rounded-3xl border border-slate-200 bg-white p-6 shadow-sm hover:border-[#b91c1c]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                          Unit {u.unitCode}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {(u.pendingMessagesCount || 0) > 0 && (
                            <span className="rounded-full bg-[#b91c1c] px-2.5 py-0.5 text-xs font-bold text-white">
                              Request Msg
                            </span>
                          )}
                          <span
                            className={`rounded-full px-3 py-0.5 text-xs font-bold uppercase ${
                              u.verificationStatus === 'verified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : u.verificationStatus === 'changes_requested'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-900'
                            }`}
                          >
                            {u.verificationStatus.replace('_', ' ')}
                          </span>
                        </div>
                      </div>

                      <h3 className="mt-3 font-serif text-xl font-bold text-[#0b2247]">
                        {u.displayUnitName}
                      </h3>
                      <p className="text-sm font-bold text-[#b91c1c]">
                        {u.region} · {u.district}
                      </p>

                      <dl className="mt-4 space-y-2 rounded-2xl bg-slate-50 p-4 text-sm">
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold text-slate-600">PO:</dt>
                          <dd className="text-right font-semibold text-[#0b2247]">{u.poName}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold text-slate-600">Contact:</dt>
                          <dd className="text-right">{u.poPhone}</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold text-slate-600">Volunteers:</dt>
                          <dd className="text-right font-bold text-[#0b2247]">
                            {u.volunteersCount || 0} listed ({u.regularCampCount || 0}/50 +{' '}
                            {u.extraCampCount || 0} Extra)
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="font-bold text-slate-600">Camp Place:</dt>
                          <dd className="max-w-[175px] truncate text-right font-medium">
                            {u.campPlace || u.adoptedVillage}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-4 flex items-center justify-between text-sm font-bold text-[#0b2247]">
                        <span className="inline-flex items-center gap-1.5 text-[#b91c1c]">
                          <Users size={15} /> Inspect unit & students →
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <MapPin size={13} /> {u.campDates || 'Pending'}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>

                <div className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                  <button
                    type="button"
                    disabled={unitPage <= 1}
                    onClick={() => setUnitPage((p) => Math.max(1, p - 1))}
                    className="rounded-full bg-slate-100 px-5 py-2.5 text-sm font-bold text-[#0b2247] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-sm font-bold text-[#0b2247]">
                    Showing {unitsList.length} of {unitsTotal} units · Page {unitPage} of{' '}
                    {Math.max(1, Math.ceil(unitsTotal / 18))}
                  </span>
                  <button
                    type="button"
                    disabled={unitPage >= Math.ceil(unitsTotal / 18)}
                    onClick={() => setUnitPage((p) => p + 1)}
                    className="rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {/* TAB 2: PO VERIFICATION MESSAGES INBOX */}
            {tab === 'messages' && (
              <div className="mt-6 space-y-4">
                {messages.map((m) => (
                  <article
                    key={m._id}
                    className={`flex flex-col justify-between gap-4 rounded-3xl border bg-white p-7 shadow-md lg:flex-row lg:items-center ${
                      m.requestType === 'extra_students'
                        ? 'border-2 border-[#b91c1c]/45'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                          Unit {m.unitCode} · {m.region}
                        </span>
                        {m.requestType === 'extra_students' && (
                          <span className="rounded-full bg-[#b91c1c] px-3.5 py-1 text-xs font-extrabold uppercase text-white">
                            Extra Student Certificate Request
                          </span>
                        )}
                        <span className="rounded-full bg-amber-100 px-3.5 py-1 text-xs font-bold text-[#b91c1c]">
                          Regular Camp: {m.regularCampCount}/50 · Extra: {m.extraCampCount}
                        </span>
                        <span
                          className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase ${
                            m.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {m.status}
                        </span>
                      </div>
                      <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                        {m.collegeName}
                      </h3>
                      <p className="text-sm font-semibold text-[#b91c1c]">
                        PO: {m.poName} ({m.poPhone}) · Camp Place: {m.campPlace} ({m.campDates})
                      </p>
                      <p className="mt-2 rounded-2xl bg-slate-50 p-4 text-base text-[#0b2247]">
                        &ldquo;{m.message}&rdquo;
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void openUnitDeepDive(m.unitCode)}
                        className="rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                      >
                        Inspect Students
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadWithAuth(`/api/master/units/${m.unitCode}/camp-students.xlsx`)
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0b2247] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133468]"
                      >
                        <FileSpreadsheet size={15} /> Student List (.xlsx)
                      </button>
                      <button
                        type="button"
                        onClick={() => void resolveMessage(m._id, 'verified')}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
                      >
                        <CheckCircle2 size={16} />{' '}
                        {m.requestType === 'extra_students'
                          ? 'Verify & Grant Extra Permission'
                          : 'Verify Unit & Unlock Regular Certs'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* TAB 3: SMART SEARCH & CONSOLIDATED REPORT GENERATOR */}
            {tab === 'analytics' && (
              <div className="mt-6 space-y-6">
                <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-md">
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                    <div>
                      <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                        Search Events & Auto-Generate Consolidated Reports
                      </h2>
                      <p className="text-sm text-slate-600">
                        Search <strong>&ldquo;blood donated&rdquo;</strong>,{' '}
                        <strong>&ldquo;tree&rdquo;</strong>, or any keyword to sort events and
                        download consolidated PDF/Excel reports.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewModal({
                            title: `Consolidated Event Report Preview (${searchResults.length} Events)`,
                            subtitle: `Filter: "${actQuery || 'All'}" · Region: ${actRegion} · Sorted by ${actSortBy}`,
                            kind: 'report',
                            url: '',
                            downloadUrl: `/api/master/activities/consolidated-report.pdf?${currentSearchParams}`,
                            reportData: {
                              query: actQuery || 'All Verified Events',
                              summary: searchSummary,
                              rows: searchResults,
                            },
                          })
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-5 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                      >
                        <Eye size={16} /> Preview Consolidated Report
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadWithAuth(
                            `/api/master/activities/consolidated-report.pdf?${currentSearchParams}`,
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#991b1b]"
                      >
                        <Download size={16} /> Download Consolidated PDF
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadWithAuth(
                            `/api/master/activities/consolidated-report.xlsx?${currentSearchParams}`,
                          )
                        }
                        className="inline-flex items-center gap-2 rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#133262]"
                      >
                        <FileSpreadsheet size={16} /> Export Excel (.xlsx)
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                    <div className="relative lg:col-span-2">
                      <Search size={17} className="absolute top-3.5 left-3.5 text-[#0b2247]" />
                      <input
                        value={actQuery}
                        onChange={(e) => setActQuery(e.target.value)}
                        placeholder='Search e.g. "blood donated", college, district...'
                        className="w-full rounded-xl border border-slate-300 py-2.5 pr-3 pl-10 text-base"
                      />
                    </div>
                    <select
                      value={actRegion}
                      onChange={(e) => setActRegion(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                    >
                      {REGIONS.map((r) => (
                        <option key={r} value={r}>{r === 'ALL' ? 'All Regions' : r}</option>
                      ))}
                    </select>
                    <select
                      value={actCategory}
                      onChange={(e) => setActCategory(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                    >
                      <option value="ALL">All Categories</option>
                      <option value="Blood Donation">Blood Donation</option>
                      <option value="Tree Plantation">Tree Plantation</option>
                      <option value="Village Outreach">Village Outreach</option>
                      <option value="Cleanliness Drive">Cleanliness Drive</option>
                      <option value="Digital Literacy">Digital Literacy</option>
                    </select>
                    <select
                      value={actSortBy}
                      onChange={(e) => setActSortBy(e.target.value)}
                      className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                    >
                      <option value="eventDate">Sort: Event Date</option>
                      <option value="participantsCount">Sort: Participants</option>
                      <option value="bloodUnitsCollected">Sort: Blood Units</option>
                      <option value="collegeName">Sort: College Name</option>
                    </select>
                    <select
                      value={actSortOrder}
                      onChange={(e) => setActSortOrder(e.target.value as 'asc' | 'desc')}
                      className="rounded-xl border border-slate-300 px-3 py-2.5 text-base"
                    >
                      <option value="desc">Highest / Newest</option>
                      <option value="asc">Lowest / Oldest</option>
                    </select>
                  </div>
                </div>

                {searchSummary && (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                    <div className="rounded-2xl bg-[#0b2247] p-5 text-center text-white">
                      <p className="font-serif text-3xl font-bold text-[#fbbf24]">
                        {searchSummary.totalEvents}
                      </p>
                      <p className="text-xs font-bold uppercase">Matched Events</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                      <p className="font-serif text-3xl font-bold text-[#0b2247]">
                        {searchSummary.uniqueColleges}
                      </p>
                      <p className="text-xs font-bold uppercase text-slate-600">Colleges</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                      <p className="font-serif text-3xl font-bold text-[#b91c1c]">
                        {searchSummary.totalParticipants}
                      </p>
                      <p className="text-xs font-bold uppercase text-slate-600">Participants</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
                      <p className="font-serif text-3xl font-bold text-[#0b2247]">
                        {searchSummary.totalBeneficiaries}
                      </p>
                      <p className="text-xs font-bold uppercase text-slate-600">Beneficiaries</p>
                    </div>
                    <div className="rounded-2xl bg-[#b91c1c] p-5 text-center text-white">
                      <p className="font-serif text-3xl font-bold">{searchSummary.totalBloodUnits}</p>
                      <p className="text-xs font-bold uppercase">Blood Units</p>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-3xl border border-slate-200 bg-white p-7 shadow-md">
                  <table className="w-full text-left text-base">
                    <thead className="border-b border-slate-200 text-xs font-bold uppercase text-[#0b2247]">
                      <tr>
                        <th className="py-3 pr-3">College & Unit</th>
                        <th className="py-3 pr-3">Region / District</th>
                        <th className="py-3 pr-3">Event & Date</th>
                        <th className="py-3 pr-3">Participants</th>
                        <th className="py-3 pr-3">Output</th>
                        <th className="py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {searchResults.map((a) => (
                        <tr key={a._id}>
                          <td className="py-3.5 pr-3">
                            <p className="font-bold text-[#0b2247]">{a.collegeName}</p>
                            <p className="text-sm font-semibold text-[#b91c1c]">Unit {a.unitCode}</p>
                          </td>
                          <td className="py-3.5 pr-3 text-sm text-slate-700">
                            {a.region} · {a.district}
                          </td>
                          <td className="py-3.5 pr-3">
                            <p className="font-semibold text-[#0b2247]">{a.title}</p>
                            <p className="text-sm text-slate-600">
                              {a.category} · {a.eventDate}
                            </p>
                          </td>
                          <td className="py-3.5 pr-3 font-bold text-[#b91c1c]">
                            {a.participantsCount}
                          </td>
                          <td className="py-3.5 pr-3 text-sm font-bold text-[#0b2247]">
                            {a.bloodUnitsCollected > 0
                              ? `${a.bloodUnitsCollected} Blood Units`
                              : a.saplingsPlanted > 0
                                ? `${a.saplingsPlanted} Trees`
                                : `${a.beneficiariesCount} Beneficiaries`}
                          </td>
                          <td className="py-3.5 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  void openAuthedPreview(
                                    `Event Report Preview — ${a.title}`,
                                    `/api/units/${a.unitCode}/activities/${a._id}/report.pdf`,
                                    undefined,
                                    `${a.collegeName} · ${a.eventDate}`,
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0b2247] hover:bg-slate-200"
                              >
                                <Eye size={12} /> Preview PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => void verifyActivity(a._id, 'verified', true)}
                                className="rounded-full bg-[#0b2247] px-3.5 py-1.5 text-xs font-bold text-white"
                              >
                                {a.status === 'verified' ? 'Verified' : 'Verify'}
                              </button>
                              <button
                                type="button"
                                onClick={() => void verifyActivity(a._id, 'changes_requested', false)}
                                className="rounded-full bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700"
                              >
                                Flag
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

            {/* TAB 4: SPECIAL CAMPS */}
            {tab === 'camps' && (
              <div className="mt-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
                  <div>
                    <h2 className="font-serif text-2xl font-bold text-[#0b2247]">
                      Download Camp Attended Students List (All 400 Units)
                    </h2>
                    <p className="text-sm text-slate-600">
                      Export the verified roster of every student who attended Special Camp (Regular
                      50 + Extra &gt;50) in Excel or PDF.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => downloadWithAuth('/api/master/camps/students.xlsx?region=ALL')}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-800"
                    >
                      <FileSpreadsheet size={16} /> All Camp Students (.xlsx)
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadWithAuth('/api/master/camps/students.pdf?region=ALL')}
                      className="inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#991b1b]"
                    >
                      <Download size={16} /> All Camp Students (PDF)
                    </button>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2">
                  {camps.map((c) => (
                    <article
                      key={c._id}
                      className="rounded-3xl border border-slate-200 bg-white p-7 shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                          Unit {c.unitCode} · {c.region}
                        </span>
                        <span
                          className={`rounded-full px-3.5 py-1 text-xs font-bold uppercase ${
                            c.status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {c.status}
                        </span>
                      </div>
                      <h3 className="mt-4 font-serif text-2xl font-bold text-[#0b2247]">
                        {c.adoptedVillage} — {c.collegeName}
                      </h3>
                      <p className="mt-1.5 text-sm font-bold text-[#b91c1c]">
                        {c.startDate} to {c.endDate} ({c.durationDays} days) · {c.plannedCampers}{' '}
                        Campers · {c.endDate <= todayIso ? 'Completed' : 'Upcoming / Ongoing'}
                      </p>
                      <div className="mt-5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            downloadWithAuth(`/api/master/units/${c.unitCode}/camp-students.xlsx`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <FileSpreadsheet size={15} /> Student List (.xlsx)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            downloadWithAuth(`/api/master/units/${c.unitCode}/camp-students.pdf`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                        >
                          <Download size={15} /> Student List (PDF)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void openAuthedPreview(
                              `Certificate Draft Preview — Unit ${c.unitCode}`,
                              `/api/units/${c.unitCode}/certificates.pdf?preview=1`,
                              c.status === 'verified' && c.endDate <= todayIso
                                ? `/api/units/${c.unitCode}/certificates.pdf`
                                : undefined,
                              `${c.collegeName} · ${c.startDate} to ${c.endDate}`,
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                        >
                          <Eye size={15} /> Preview Cert Draft
                        </button>
                        {c.proposalFileUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              openStaticFilePreview(
                                `Camp Proposal — ${c.adoptedVillage}`,
                                c.proposalFileUrl!,
                                c.proposalFileName || `${c.unitCode} Proposal`,
                              )
                            }
                            className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-slate-200"
                          >
                            <Eye size={15} /> Preview Proposal
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void verifyCamp(c._id, 'verified')}
                          className="inline-flex items-center gap-1.5 rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white"
                        >
                          <CheckCircle2 size={16} /> Verify Camp
                        </button>
                        <button
                          type="button"
                          onClick={() => void openUnitDeepDive(c.unitCode)}
                          className="rounded-full bg-[#0b2247] px-4 py-2.5 text-sm font-bold text-white"
                        >
                          Inspect Students
                        </button>
                        <button
                          type="button"
                          onClick={() => void verifyCamp(c._id, 'changes_requested')}
                          className="inline-flex items-center gap-1 rounded-full bg-red-50 px-4 py-2.5 text-sm font-bold text-red-700"
                        >
                          <XCircle size={16} /> Reject
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: DOCUMENTS */}
            {tab === 'documents' && (
              <div className="mt-6 space-y-4">
                {documents.map((doc) => (
                  <article
                    key={doc._id}
                    className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-7 shadow-md sm:flex-row sm:items-center"
                  >
                    <div>
                      <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                        Unit {doc.unitCode} · {doc.docType.replace('_', ' ')}
                      </span>
                      <h3 className="mt-2.5 font-serif text-2xl font-bold text-[#0b2247]">
                        {doc.title}
                      </h3>
                      <p className="text-sm text-slate-600">{doc.collegeName}</p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          openStaticFilePreview(
                            doc.title,
                            doc.fileUrl,
                            `${doc.collegeName} · ${doc.fileName}`,
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#133262]"
                      >
                        <Eye size={15} /> Preview
                      </button>
                      <a
                        href={doc.fileUrl}
                        download={doc.fileName}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-5 py-2.5 text-sm font-bold text-[#0b2247]"
                      >
                        <Download size={15} /> Save File
                      </a>
                      <button
                        type="button"
                        onClick={() => void verifyDocument(doc._id, 'verified')}
                        className="rounded-full bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white"
                      >
                        Verify
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* TAB 6: NO-CODE PUBLIC PAGE CMS */}
            {tab === 'cms' && (
              <div className="mt-6">
                <MasterCmsEditor onNotify={notify} />
              </div>
            )}
          </>
        )}
      </div>

      {/* MASTER PREVIEW MODAL OVERLAY */}
      {previewModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 bg-[#0b2247] px-6 py-4 text-white">
              <div className="min-w-0">
                <h3 className="truncate font-serif text-xl font-bold">{previewModal.title}</h3>
                {previewModal.subtitle && (
                  <p className="truncate text-xs font-semibold text-amber-300">
                    {previewModal.subtitle}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {previewModal.downloadUrl && (
                  <button
                    type="button"
                    onClick={() => downloadWithAuth(previewModal.downloadUrl!)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#f59e0b] px-4 py-2 text-xs font-bold text-[#0b2247] hover:bg-amber-400"
                  >
                    <Download size={14} /> Download PDF
                  </button>
                )}
                <button
                  type="button"
                  onClick={closePreview}
                  aria-label="Close preview modal"
                  className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-[#b91c1c]"
                >
                  <X size={16} /> Close
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto bg-slate-100 p-4">
              {previewModal.kind === 'certificate' &&
              previewModal.certVolunteers &&
              previewModal.certVolunteers.length > 0 &&
              previewModal.certUnit ? (
                (() => {
                  const idx = Math.min(
                    previewModal.certIndex || 0,
                    previewModal.certVolunteers.length - 1,
                  )
                  const vol = previewModal.certVolunteers[idx]
                  const u = previewModal.certUnit
                  const cleanCollege = u.collegeName.replace(/\s+college$/i, '')
                  const serial = vol.certificateSlNo || '202600001'
                  const issueDate = vol.certificateIssuedAt
                    ? vol.certificateIssuedAt.slice(0, 10)
                    : new Date().toISOString().slice(0, 10)
                  return (
                    <div className="mx-auto max-w-4xl space-y-4">
                      {previewModal.certVolunteers.length > 1 && (
                        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#0b2247]">
                          <button
                            type="button"
                            disabled={idx <= 0}
                            onClick={() =>
                              setPreviewModal({ ...previewModal, certIndex: Math.max(0, idx - 1) })
                            }
                            className="rounded-lg bg-slate-100 px-3 py-1.5 disabled:opacity-40"
                          >
                            ← Previous Student
                          </button>
                          <span>
                            Certificate {idx + 1} of {previewModal.certVolunteers.length} · SL.NO.{' '}
                            {serial}
                          </span>
                          <button
                            type="button"
                            disabled={idx >= previewModal.certVolunteers.length - 1}
                            onClick={() =>
                              setPreviewModal({
                                ...previewModal,
                                certIndex: Math.min(
                                  previewModal.certVolunteers!.length - 1,
                                  idx + 1,
                                ),
                              })
                            }
                            className="rounded-lg bg-slate-100 px-3 py-1.5 disabled:opacity-40"
                          >
                            Next Student →
                          </button>
                        </div>
                      )}

                      <div className="relative mx-auto aspect-[1280/904] w-full overflow-hidden rounded-lg border border-slate-300 bg-white shadow-xl">
                        <img
                          src="/media/certificate-template.jpeg"
                          alt="NSS Certificate Specimen"
                          className="h-full w-full object-fill select-none"
                        />
                        {/* Mask old tiny SL.NO. and render enlarged aligned SL.NO. */}
                        <div
                          className="absolute flex items-baseline gap-1.5 bg-white px-2 py-0.5"
                          style={{ left: '5.8%', top: '18.6%', minWidth: '18%' }}
                        >
                          <span className="text-[11px] font-bold tracking-wide text-slate-600 sm:text-xs">
                            SL.NO.
                          </span>
                          <span className="text-sm font-extrabold tracking-tight text-[#1b2a5b] sm:text-lg">
                            {serial}
                          </span>
                        </div>
                        {/* Mask blank dotted lines & render filled certificate text */}
                        <div
                          className="absolute bg-white px-4 py-2 sm:px-6"
                          style={{ left: '5%', right: '5%', top: '49.2%', height: '29.6%' }}
                        >
                          <p className="font-serif text-sm leading-relaxed text-[#1b2a5b] italic sm:text-lg sm:leading-loose">
                            Mr/Ms.{' '}
                            <strong className="underline">
                              {vol.name} ({vol.registerNumber})
                            </strong>{' '}
                            student of class{' '}
                            <strong className="underline">
                              {vol.yearOfStudy} {vol.branch}
                            </strong>{' '}
                            of{' '}
                            <strong className="underline">
                              {cleanCollege} (Unit {u.unitCode})
                            </strong>{' '}
                            college has rendered social service from{' '}
                            <strong className="underline">{vol.serviceFrom || '01-07-2024'}</strong>{' '}
                            to{' '}
                            <strong className="underline">{vol.serviceTo || '31-03-2026'}</strong>{' '}
                            as NSS volunteer and attended NSS special camp from{' '}
                            <strong className="underline">{vol.campFrom || '06-01-2026'}</strong> to{' '}
                            <strong className="underline">{vol.campTo || '12-01-2026'}</strong>.
                          </p>
                        </div>
                        {/* Issue date */}
                        <span
                          className="absolute text-[10px] font-bold text-[#1b2a5b] sm:text-xs"
                          style={{ left: '6.2%', top: '86.5%' }}
                        >
                          {issueDate}
                        </span>
                      </div>
                    </div>
                  )
                })()
              ) : previewModal.kind === 'report' && previewModal.reportData ? (
                <div className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow">
                  <h4 className="font-serif text-2xl font-bold text-[#0b2247]">
                    Anna University State NSS Cell — Consolidated Activity Statement
                  </h4>
                  <p className="mt-1 text-sm text-slate-600">
                    Search Filter: <strong>{previewModal.reportData.query}</strong>
                  </p>
                  {previewModal.reportData.summary && (
                    <div className="mt-4 grid grid-cols-4 gap-3 border-y border-slate-200 py-3 text-center">
                      <div>
                        <p className="font-serif text-xl font-bold text-[#0b2247]">
                          {previewModal.reportData.summary.totalEvents}
                        </p>
                        <p className="text-xs text-slate-600">Events</p>
                      </div>
                      <div>
                        <p className="font-serif text-xl font-bold text-[#0b2247]">
                          {previewModal.reportData.summary.uniqueColleges}
                        </p>
                        <p className="text-xs text-slate-600">Colleges</p>
                      </div>
                      <div>
                        <p className="font-serif text-xl font-bold text-[#0b2247]">
                          {previewModal.reportData.summary.totalParticipants}
                        </p>
                        <p className="text-xs text-slate-600">Participants</p>
                      </div>
                      <div>
                        <p className="font-serif text-xl font-bold text-[#b91c1c]">
                          {previewModal.reportData.summary.totalBloodUnits}
                        </p>
                        <p className="text-xs text-slate-600">Blood Units</p>
                      </div>
                    </div>
                  )}
                  <table className="mt-4 w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-[#0b2247]">
                      <tr>
                        <th className="py-2 pr-3">College &amp; Unit</th>
                        <th className="py-2 pr-3">Event</th>
                        <th className="py-2 pr-3">Participants</th>
                        <th className="py-2">Output</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewModal.reportData.rows.map((r) => (
                        <tr key={r._id}>
                          <td className="py-2 pr-3 font-semibold">
                            {r.collegeName} ({r.unitCode})
                          </td>
                          <td className="py-2 pr-3">{r.title}</td>
                          <td className="py-2 pr-3 font-bold">{r.participantsCount}</td>
                          <td className="py-2 font-bold text-[#b91c1c]">
                            {r.bloodUnitsCollected > 0
                              ? `${r.bloodUnitsCollected} Blood Units`
                              : `${r.beneficiariesCount} Beneficiaries`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : previewModal.kind === 'image' ? (
                <img
                  src={previewModal.url}
                  alt={previewModal.title}
                  className="mx-auto max-h-[76vh] rounded-lg border border-slate-300 bg-white object-contain shadow"
                />
              ) : previewModal.kind === 'webpage' ? (
                <iframe
                  title={previewModal.title}
                  src={previewModal.url}
                  className="h-[76vh] w-full rounded-lg border border-slate-300 bg-white shadow"
                />
              ) : previewModal.kind === 'pdf' ? (
                <div className="space-y-3">
                  <iframe
                    title={previewModal.title}
                    src={previewModal.url}
                    className="h-[70vh] w-full rounded-lg border border-slate-300 bg-white shadow"
                  />
                  <p className="text-center text-xs text-slate-600">
                    If your browser viewer does not render inline PDF blobs, click{' '}
                    <strong>Download PDF</strong> above to open it directly.
                  </p>
                </div>
              ) : (
                <div className="mx-auto my-12 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow">
                  <FileText size={40} className="mx-auto text-[#0b2247]" />
                  <h4 className="mt-3 font-serif text-xl font-bold text-[#0b2247]">
                    {previewModal.title}
                  </h4>
                  <p className="mt-1 text-sm text-slate-600">
                    {previewModal.subtitle || 'Office document uploaded by NSS Unit PO'}
                  </p>
                  <a
                    href={previewModal.url}
                    download
                    className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c]"
                  >
                    <Download size={16} /> Download &amp; Open File
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
