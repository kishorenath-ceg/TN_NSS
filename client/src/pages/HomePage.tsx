import { ArrowRight, ExternalLink, FileDown, FileSpreadsheet, Phone, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { usePortal } from '../context/PortalContext'
import { apiRequest } from '../lib/api'
import type { ActivityReport } from '../types/portal'

export function HomePage() {
  const { siteConfig, stats, news, campuses } = usePortal()
  const [activities, setActivities] = useState<ActivityReport[]>([])

  useEffect(() => {
    apiRequest<ActivityReport[]>('/api/public/activities')
      .then(setActivities)
      .catch(() => {})
  }, [])

  const heroTitle = siteConfig?.heroTitle || 'Anna University National Service Scheme'
  const heroTamilTitle =
    siteConfig?.heroTamilTitle || 'தேசிய நலப்பணித் திட்டம் · அண்ணா பல்கலைக்கழகம்'
  const heroSubtitle =
    siteConfig?.heroSubtitle ||
    'Coordinating 400 NSS Units across 292+ engineering colleges in Tamil Nadu — 7-day special camps, blood donation drives, UC verification, and e-certificates.'

  const regionalNotes: Record<string, string> = {
    Chennai: 'Chennai, Tiruvallur, Kancheepuram, Chengalpattu & Vellore districts',
    Coimbatore: 'Coimbatore, Erode, Salem, Namakkal & Tiruppur districts',
    Tiruchirappalli: 'Trichy, Thanjavur, Cuddalore, Villupuram & Perambalur districts',
    Tirunelveli: 'Tirunelveli, Kanyakumari, Thoothukudi & Tenkasi districts',
    Madurai: 'Madurai, Dindigul, Virudhunagar, Ramanathapuram & Sivaganga districts',
  }

  return (
    <div className="bg-[#fffdf8] text-slate-900">
      {/* 1. VIBRANT FULL-WIDTH ROYAL INDIGO CAMPUS HERO (NO FLOATING BOXES / NO COUNTDOWN) */}
      <section className="relative overflow-hidden bg-[#0c1d4a] text-white">
        <img
          src="/media/ceg-campus.png"
          alt="Anna University College of Engineering Guindy Campus"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-30"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#091538] via-[#0c1d4a]/90 to-[#0c1d4a]/55"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-5">
              <img
                src="/media/nss-logo.jpg"
                alt="NSS Emblem"
                className="h-24 w-24 rounded-full border-4 border-[#f59e0b] object-cover shadow-lg sm:h-28 sm:w-28"
              />
              <img
                src="/media/anna-univ-logo.png"
                alt="Anna University Crest"
                className="h-24 w-24 rounded-full bg-white p-1.5 object-contain shadow-lg ring-4 ring-[#f59e0b] sm:h-28 sm:w-28"
              />
              <div>
                <p className="text-sm font-extrabold uppercase tracking-[0.22em] text-[#fde047]">
                  Not Me, But You · சேவா பரமோ தர்மஃ
                </p>
                {siteConfig?.announcementPill && (
                  <p className="mt-1 text-base font-bold text-white">
                    {siteConfig.announcementPill}
                  </p>
                )}
              </div>
            </div>

            {siteConfig?.themeSettings?.showTamilHeadings !== false && (
              <p className="mt-8 font-serif text-xl font-bold text-[#fde047] sm:text-2xl">
                {heroTamilTitle}
              </p>
            )}

            <h1 className="mt-2 font-serif text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
              {heroTitle}
            </h1>

            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-100">
              {heroSubtitle}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to="/units"
                className="inline-flex items-center gap-2 rounded-md bg-[#dc2626] px-6 py-3.5 text-base font-extrabold text-white shadow-md transition hover:bg-[#b91c1c]"
              >
                Explore All 400 Units <ArrowRight size={18} />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-md bg-[#f59e0b] px-6 py-3.5 text-base font-extrabold text-[#0c1d4a] shadow-md transition hover:bg-[#fde047]"
              >
                PO / Master Portal Login
              </Link>
              <Link
                to="/downloads"
                className="inline-flex items-center gap-2 px-3 py-3 text-base font-bold text-[#fde047] underline underline-offset-4 hover:text-white"
              >
                Blank Templates &amp; Excel
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HIGH-CONTRAST DEEP CRIMSON IMPACT BAND (ZERO BOXES — OPEN TYPOGRAPHY) */}
      <section className="bg-[#991b1b] text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-8 px-4 py-10 sm:grid-cols-4 sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-4xl font-extrabold text-[#fde047] sm:text-5xl">
              {stats?.totalUnits || 400}
            </p>
            <p className="mt-1 text-base font-bold text-white">Registered NSS Units</p>
          </div>
          <div>
            <p className="font-serif text-4xl font-extrabold text-[#fde047] sm:text-5xl">
              {stats?.totalColleges || 292}+
            </p>
            <p className="mt-1 text-base font-bold text-white">Engineering Colleges</p>
          </div>
          <div>
            <p className="font-serif text-4xl font-extrabold text-[#fde047] sm:text-5xl">40,000+</p>
            <p className="mt-1 text-base font-bold text-white">Active Volunteers</p>
          </div>
          <div>
            <p className="font-serif text-4xl font-extrabold text-[#fde047] sm:text-5xl">
              {stats?.totalBloodUnits || 664}+
            </p>
            <p className="mt-1 text-base font-bold text-white">Blood Units Collected</p>
          </div>
        </div>
      </section>

      {/* 3. WARM IVORY FLOW SECTION: CONSTITUENT CAMPUSES (CEG · MIT · SAP · ACET — NO BORDER BOXES!) */}
      <section className="bg-[#fff9ed] py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#0c1d4a]/20 pb-4">
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-[#991b1b]">
                University Departments &amp; Constituent Campuses
              </p>
              <h2 className="mt-1 font-serif text-3xl font-extrabold text-[#0c1d4a] sm:text-4xl">
                CEG · MIT · SAP · ACET Campus Branches
              </h2>
            </div>
            <p className="text-base font-medium text-slate-700">
              Click <strong>CEG</strong> to open the dedicated CEG NSS project, or browse MIT, SAP
              &amp; ACET units.
            </p>
          </div>

          <div className="mt-10 grid gap-10 md:grid-cols-2 lg:grid-cols-4">
            {campuses.map((branch, idx) => {
              const barColors = ['bg-[#991b1b]', 'bg-[#0c1d4a]', 'bg-[#065f46]', 'bg-[#b45309]']
              const isCegDirect = branch.slug === 'ceg' && Boolean(branch.externalProjectUrl)
              return (
                <div key={branch.slug} className="flex flex-col justify-between">
                  <div>
                    <div className={`h-1.5 w-16 ${barColors[idx % barColors.length]}`} />
                    <div className="mt-4 flex items-baseline justify-between gap-2">
                      <span className="font-serif text-3xl font-extrabold text-[#0c1d4a]">
                        {branch.shortName}
                      </span>
                      <span className="text-sm font-extrabold text-[#991b1b]">
                        {branch.units.length} {branch.units.length === 1 ? 'Unit' : 'Units'}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold leading-snug text-slate-900">
                      {branch.fullName}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-slate-700">{branch.tamilName}</p>
                    <p className="mt-2 text-base text-slate-600">{branch.tagline}</p>
                  </div>

                  <div className="mt-5">
                    {isCegDirect ? (
                      <div className="flex flex-wrap items-center gap-4">
                        <a
                          href={branch.externalProjectUrl}
                          className="inline-flex items-center gap-1.5 text-base font-extrabold text-[#991b1b] underline underline-offset-4 hover:text-[#0c1d4a]"
                        >
                          Open CEG NSS Site <ExternalLink size={16} />
                        </a>
                        <Link
                          to="/campus/ceg"
                          className="text-sm font-bold text-[#0c1d4a] hover:underline"
                        >
                          12 Units →
                        </Link>
                      </div>
                    ) : (
                      <Link
                        to={`/campus/${branch.slug}`}
                        className="inline-flex items-center gap-1.5 text-base font-extrabold text-[#0c1d4a] underline underline-offset-4 hover:text-[#991b1b]"
                      >
                        Explore {branch.shortName} ({branch.units.length}) <ArrowRight size={16} />
                      </Link>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* 4. RICH FOREST EMERALD FULL-WIDTH BAND: 5 REGIONS DIRECTORY (ZERO BOXES, 14:1 CONTRAST) */}
      <section className="bg-[#064e3b] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-emerald-400/30 pb-4">
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-[#fde047]">
                Statewide Territorial Network
              </p>
              <h2 className="mt-1 font-serif text-3xl font-extrabold text-white sm:text-4xl">
                400 Units Across 5 Regional Directorates
              </h2>
            </div>
            <Link
              to="/units"
              className="text-base font-bold text-[#fde047] underline underline-offset-4 hover:text-white"
            >
              View All 400 Units Directory →
            </Link>
          </div>

          <div className="mt-4 divide-y divide-emerald-700/70">
            {(stats?.regions || []).map((r) => (
              <Link
                key={r.region}
                to={`/units?region=${encodeURIComponent(r.region)}`}
                className="flex flex-col justify-between gap-2 py-5 transition hover:bg-emerald-900/50 sm:flex-row sm:items-center sm:px-3"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
                  <span className="w-48 font-serif text-2xl font-extrabold text-[#fde047]">
                    {r.region}
                  </span>
                  <span className="text-base text-emerald-50">
                    {regionalNotes[r.region] || 'Affiliated engineering colleges'}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-5">
                  <span className="text-lg font-extrabold text-white">{r.units} Units</span>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-[#fde047]">
                    Browse <ArrowRight size={15} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. CRISP WHITE SECTION: NOTICEBOARD CIRCULARS + STATE CELL MISSION */}
      <section className="bg-white py-14">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <div className="flex items-end justify-between border-b-2 border-[#991b1b] pb-3">
              <h2 className="font-serif text-3xl font-extrabold text-[#0c1d4a]">
                Latest Circulars &amp; Announcements
              </h2>
              <Link to="/news" className="text-base font-bold text-[#991b1b] hover:underline">
                All Notices →
              </Link>
            </div>

            <div className="divide-y divide-slate-200">
              {news.slice(0, 5).map((item) => (
                <article key={item._id} className="py-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider">
                    <span className="text-[#991b1b]">
                      {item.category} {item.pinned ? '· PINNED NOTICE' : ''}
                    </span>
                    <span className="text-slate-500">{item.publishedDate}</span>
                  </div>
                  <h3 className="mt-1 font-serif text-xl font-bold text-[#0c1d4a]">
                    {item.title}
                  </h3>
                  {item.tamilTitle && (
                    <p className="mt-0.5 text-sm font-bold text-[#065f46]">{item.tamilTitle}</p>
                  )}
                  <p className="mt-1.5 text-base leading-relaxed text-slate-700">{item.summary}</p>
                  {item.attachmentUrl && (
                    <a
                      href={item.attachmentUrl}
                      download
                      className="mt-2.5 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0c1d4a] underline underline-offset-4 hover:text-[#991b1b]"
                    >
                      <FileDown size={15} /> Download Circular
                    </a>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="space-y-8 lg:col-span-5">
            <div className="border-l-4 border-[#991b1b] pl-6">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#991b1b]">
                State NSS Cell Overview
              </p>
              <h2 className="mt-1.5 font-serif text-2xl font-extrabold text-[#0c1d4a]">
                {siteConfig?.missionHeading || 'About Anna University NSS Cell'}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-700">
                {siteConfig?.missionParagraph}
              </p>
            </div>

            <div className="pt-2">
              <h3 className="border-b-2 border-[#064e3b] pb-2 font-serif text-2xl font-bold text-[#064e3b]">
                Core Portal Workflows
              </h3>
              <ol className="mt-2 divide-y divide-slate-200">
                {(siteConfig?.highlightCards || []).map((card, i) => (
                  <li key={i} className="py-4">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#991b1b]">
                      0{i + 1} · {card.badge}
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-[#0c1d4a]">{card.title}</p>
                    <p className="mt-1 text-base text-slate-600">{card.description}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {/* 6. MIDNIGHT NAVY FIELD PHOTOGRAPHY STRIP (NO WHITE CARD BORDERS) */}
      <section className="bg-[#0f172a] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-700 pb-4">
            <div>
              <p className="text-sm font-extrabold uppercase tracking-widest text-[#fde047]">
                Verified Field Reports &amp; Photography
              </p>
              <h2 className="mt-1 font-serif text-3xl font-extrabold text-white sm:text-4xl">
                Recent NSS Outreach Across Tamil Nadu
              </h2>
            </div>
            <Link
              to="/activities"
              className="text-base font-bold text-[#fde047] underline underline-offset-4 hover:text-white"
            >
              Explore All Activities →
            </Link>
          </div>

          <div className="mt-8 grid gap-10 md:grid-cols-3">
            {activities.slice(0, 3).map((act, idx) => {
              const fallbackImgs = [
                '/media/camp-volunteers.jpg',
                '/media/community-rally.jpg',
                '/media/ceg-campus.png',
              ]
              return (
                <article key={act._id} className="flex flex-col">
                  <img
                    src={act.photoUrls[0] || fallbackImgs[idx % fallbackImgs.length]}
                    alt={act.title}
                    className="aspect-[16/10] w-full object-cover shadow-lg"
                  />
                  <p className="mt-4 text-xs font-extrabold uppercase tracking-wider text-[#fde047]">
                    {act.category} · {act.region} · {act.eventDate}
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl font-bold leading-snug text-white">
                    {act.title}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-slate-300">{act.collegeName}</p>
                  <p className="mt-2 line-clamp-2 text-base text-slate-200">{act.description}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* 7. WARM SAFFRON-CREAM BAND: BLANK TEMPLATES & OFFICIAL NSS ANTHEM */}
      <section className="bg-[#fef3c7] py-14 text-[#0c1d4a]">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-7">
            <h2 className="border-b-2 border-[#0c1d4a] pb-2 font-serif text-2xl font-extrabold text-[#0c1d4a]">
              Download Official Blank Forms &amp; Sample Excel
            </h2>
            <ul className="mt-3 divide-y divide-amber-900/20">
              {(siteConfig?.downloadForms || []).filter((f) => f.enabled).slice(0, 4).map((form) => (
                <li
                  key={form.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div>
                    <p className="text-base font-extrabold text-[#0c1d4a]">{form.title}</p>
                    <p className="text-sm text-slate-800">{form.description}</p>
                  </div>
                  <div className="flex shrink-0 gap-4">
                    <a
                      href={form.fileUrl}
                      download
                      className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#991b1b] underline underline-offset-4"
                    >
                      <FileDown size={15} /> Blank Form
                    </a>
                    {form.id === 'form-volunteers' && (
                      <a
                        href="/api/public/sample-volunteers-excel.xlsx"
                        download
                        className="inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0c1d4a] underline underline-offset-4"
                      >
                        <FileSpreadsheet size={15} /> Sample Excel
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5">
            {siteConfig?.themeSettings?.showSongPlayer !== false && (
              <div className="border-l-4 border-[#064e3b] pl-6">
                <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#064e3b]">
                  <Volume2 size={16} /> Official NSS Song (Lakshya Geet)
                </p>
                <h3 className="mt-1 font-serif text-2xl font-extrabold text-[#0c1d4a]">
                  Uthe Samaj Ke Liye Uthe
                </h3>
                <p className="mt-1 text-base text-slate-800">
                  Not Me, But You · Official NSS Orientation Anthem.
                </p>
                <audio
                  controls
                  preload="none"
                  src="/media/uthe-samaj.mp3"
                  className="mt-4 w-full"
                />
                <p className="mt-5 flex items-center gap-2 text-base font-bold text-[#0c1d4a]">
                  <Phone size={16} className="text-[#991b1b]" />
                  NSS Cell Helpline: {siteConfig?.footerContact?.phone || '+91 44 2235 7000'}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
