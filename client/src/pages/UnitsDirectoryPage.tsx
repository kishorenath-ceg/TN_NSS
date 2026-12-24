import { CheckCircle2, Clock, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'
import { apiRequest } from '../lib/api'
import type { NssUnit } from '../types/portal'

export function UnitsDirectoryPage() {
  const [searchParams] = useSearchParams()
  const { stats } = usePortal()
  const [region, setRegion] = useState(searchParams.get('region') || 'ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [units, setUnits] = useState<NssUnit[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams({
      region,
      search,
      page: String(page),
      limit: '24',
    })
    apiRequest<{ items: NssUnit[]; total: number }>(`/api/public/units?${params.toString()}`)
      .then((res) => {
        setUnits(res.items)
        setTotal(res.total)
      })
      .finally(() => setLoading(false))
  }, [region, search, page])

  const totalPages = Math.max(1, Math.ceil(total / 24))

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="Tamil Nadu NSS Network"
        tamilSubtitle="400 நாட்டு நலப்பணித் திட்ட அலகுகள் · 292+ கல்லூரிகள்"
        title="400 NSS Units Directory"
        subtitle="Browse every registered NSS unit across Chennai, Coimbatore, Tiruchirappalli, Tirunelveli, and Madurai regions."
        variant="lamp"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRegion('ALL')
                setPage(1)
              }}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                region === 'ALL'
                  ? 'bg-[#0b2247] text-white shadow'
                  : 'bg-slate-100 text-[#0b2247] hover:bg-slate-200'
              }`}
            >
              All Regions ({stats?.totalUnits || 400})
            </button>
            {(stats?.regions || []).map((r) => (
              <button
                key={r.region}
                type="button"
                onClick={() => {
                  setRegion(r.region)
                  setPage(1)
                }}
                className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  region === r.region
                    ? 'bg-[#b91c1c] text-white shadow'
                    : 'bg-slate-100 text-[#0b2247] hover:bg-slate-200'
                }`}
              >
                {r.region} ({r.units})
              </button>
            ))}
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search size={18} className="absolute top-3.5 left-4 text-[#0b2247]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search by College Name, NSS Unit Code, District, TNEA Code, or PO Name..."
                className="w-full rounded-full border border-slate-300 bg-slate-50 py-3 pr-4 pl-11 text-base outline-none focus:border-[#0b2247]"
              />
            </div>
            <p className="text-base font-bold text-[#0b2247]">
              Showing {units.length} of {total} units
            </p>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-base font-bold text-[#0b2247]">
            Loading units across Tamil Nadu...
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {units.map((u) => (
              <article
                key={u.unitCode}
                className="kinetic-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                      Unit {u.unitCode}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        u.verificationStatus === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {u.verificationStatus === 'verified' ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <Clock size={14} />
                      )}
                      {u.verificationStatus === 'verified' ? 'Verified' : 'Active'}
                    </span>
                  </div>
                  <h3 className="mt-3 font-serif text-xl font-bold leading-snug text-[#0b2247]">
                    {u.displayUnitName}
                  </h3>
                  <p className="mt-1 text-sm font-bold text-[#b91c1c]">
                    {u.region} Region · {u.district}
                  </p>
                  <dl className="mt-4 space-y-2 text-sm text-slate-700">
                    <div className="flex justify-between gap-2">
                      <dt className="font-bold">Programme Officer:</dt>
                      <dd className="text-right font-medium text-[#0b2247]">{u.poName}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="font-bold">TNEA Code:</dt>
                      <dd>{u.tneaCode}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="font-bold">Adopted Village:</dt>
                      <dd className="max-w-[180px] truncate text-right">{u.adoptedVillage}</dd>
                    </div>
                  </dl>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-sm font-bold text-[#0b2247]">
                  <span>{u.enrolledTotal} Volunteers</span>
                  <span className="text-[#b91c1c]">{u.poTrained} PO</span>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-[#0b2247] shadow disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-sm font-bold text-[#0b2247]">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white shadow disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
