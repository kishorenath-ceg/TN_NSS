import { ArrowLeft, Building2, ExternalLink, MapPin, ShieldCheck, Users } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'

const CEG_LOGO_UNITS = new Set([2, 3, 4, 5, 6, 7, 9, 11, 12])

export function CampusBranchPage() {
  const { slug } = useParams()
  const { campuses } = usePortal()

  const active = campuses.find((c) => c.slug === slug) || campuses[0]

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge={`Anna University Constituent Campus · ${active?.shortName || 'CEG'}`}
        tamilSubtitle={active?.tamilName || 'பொறியியல் கல்லூரி, கிண்டி'}
        title={active?.fullName || 'College of Engineering, Guindy (CEG)'}
        subtitle={
          active?.tagline ||
          'Flagship university campus NSS units representing Anna University across Tamil Nadu.'
        }
        variant="lamp"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Branch Switcher Strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-md">
          <div className="flex flex-wrap gap-2.5">
            {campuses.map((c) => (
              <Link
                key={c.slug}
                to={`/campus/${c.slug}`}
                className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  active?.slug === c.slug
                    ? 'bg-[#b91c1c] text-white shadow'
                    : 'bg-slate-100 text-[#0b2247] hover:bg-slate-200'
                }`}
              >
                {c.shortName} ({c.units.length})
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            {active?.slug === 'ceg' && active.externalProjectUrl && (
              <a
                href={active.externalProjectUrl}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0f294a] px-5 py-2.5 text-sm font-bold text-amber-300 shadow hover:bg-[#183b66]"
              >
                Open Dedicated CEG NSS Site <ExternalLink size={16} />
              </a>
            )}
            <Link
              to="/units"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-5 py-2.5 text-sm font-bold text-[#0b2247] hover:bg-amber-200"
            >
              <ArrowLeft size={16} /> All 400 TN Units
            </Link>
          </div>
        </div>

        {/* Campus Summary Card */}
        {active && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl bg-[#0b2247] p-8 text-white shadow-xl lg:col-span-5">
              <div className="flex items-center gap-4">
                <img
                  src="/media/nss-logo.jpg"
                  alt="NSS Logo"
                  className="h-20 w-20 rounded-full border-2 border-[#f59e0b] object-cover"
                />
                <img
                  src="/media/anna-univ-logo.png"
                  alt="Anna University Crest"
                  className="h-20 w-20 rounded-full bg-white p-1.5 object-contain"
                />
              </div>
              <h2 className="mt-6 font-serif text-3xl font-bold">{active.shortName} NSS Hub</h2>
              <p className="mt-2 flex items-center gap-2 text-base font-semibold text-[#fbbf24]">
                <MapPin size={17} /> {active.location}
              </p>
              <p className="mt-3 text-base leading-relaxed text-slate-200">{active.tagline}</p>

              <div className="mt-7 grid grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#133262] p-5">
                  <Building2 className="text-[#fbbf24]" size={24} />
                  <p className="mt-2 font-serif text-3xl font-bold">{active.units.length}</p>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Campus Units
                  </p>
                </div>
                <div className="rounded-2xl bg-[#133262] p-5">
                  <Users className="text-[#fbbf24]" size={24} />
                  <p className="mt-2 font-serif text-3xl font-bold">
                    {active.units.reduce((s, u) => s + (u.enrolledTotal || 0), 0)}
                  </p>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Student Volunteers
                  </p>
                </div>
              </div>
            </div>

            {/* Campus Units Grid */}
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {active.units.map((u) => {
                const padded = String(u.unitNumber).padStart(2, '0')
                const hasCegLogo = active.slug === 'ceg' && CEG_LOGO_UNITS.has(u.unitNumber)
                return (
                  <article
                    key={u.unitCode}
                    className="kinetic-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <img
                          src={
                            hasCegLogo
                              ? `/media/ceg/units/unit-${padded}.png`
                              : '/media/nss-logo.jpg'
                          }
                          alt={u.displayUnitName}
                          className="h-16 w-16 rounded-2xl border border-slate-200 bg-slate-50 object-contain p-1.5"
                        />
                        <div>
                          <span className="rounded-full bg-[#0b2247] px-3 py-1 text-xs font-bold text-white">
                            {u.unitCode}
                          </span>
                          <h3 className="mt-1.5 font-serif text-xl font-bold text-[#0b2247]">
                            Unit {u.unitNumber}
                          </h3>
                        </div>
                      </div>
                      {u.verificationStatus === 'verified' && (
                        <ShieldCheck size={20} className="text-emerald-700" />
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5 text-sm text-slate-700">
                      <p>
                        <strong>Programme Officer:</strong> {u.poName}
                      </p>
                      <p>
                        <strong>Adopted Village:</strong> {u.adoptedVillage}
                      </p>
                      <p>
                        <strong>Volunteers:</strong> {u.enrolledTotal} Enrolled · {u.poTrained}
                      </p>
                    </div>
                  </article>
                )
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
