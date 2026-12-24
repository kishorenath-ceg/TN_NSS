import { Mail, MapPin, Phone, Volume2 } from 'lucide-react'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'

export function AboutPublicPage() {
  const { siteConfig } = usePortal()

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="About National Service Scheme"
        tamilSubtitle="எனக்கல்ல உனக்கே · சேவா பரமோ தர்மஃ"
        title="About Anna University NSS Cell"
        subtitle="Building character, leadership, and social consciousness across 400 NSS units in Tamil Nadu since 1969."
        variant="lamp"
      />

      <section className="mx-auto mt-10 max-w-7xl space-y-12 px-4 sm:px-6 lg:px-8">
        {/* Vision & Annual Themes */}
        <div className="grid gap-6 lg:grid-cols-2">
          <article className="rounded-3xl border border-slate-200 bg-white p-8 shadow-md">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b91c1c]">
              Philosophy & Symbol
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#0b2247]">
              The Konark Wheel & Motto
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-700">
              Inspired by the giant wheel of the Konark Sun Temple, the 8-spoke NSS badge stands
              for dynamism, continuous social progress, and 24-hour readiness to serve the community.
              The motto <strong>&ldquo;Not Me, But You&rdquo;</strong> reflects democratic living and
              selfless service.
            </p>
          </article>

          <article className="rounded-3xl border border-amber-200 bg-amber-50 p-8 shadow-sm">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-[#b91c1c]">
              Regional Directorate Themes
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold text-[#0b2247]">
              {siteConfig?.annualThemeTitle || 'Annual Focus Areas'}
            </h2>
            <ul className="mt-4 space-y-2.5 text-base font-semibold text-[#0b2247]">
              {(siteConfig?.annualThemes || []).map((t) => (
                <li key={t} className="rounded-2xl bg-white px-5 py-3 shadow-sm">
                  • {t}
                </li>
              ))}
            </ul>
          </article>
        </div>

        {/* NSS Song Audio Player */}
        <div className="rounded-3xl bg-[#0b2247] p-8 text-white shadow-xl">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-[#fbbf24]">
                <Volume2 size={17} /> Official NSS Song
              </p>
              <h2 className="mt-1 font-serif text-3xl font-bold">
                Uthe Samaj Ke Liye Uthe (உதே சமாஜ் கே லியே)
              </h2>
              <p className="mt-1 text-base text-slate-200">
                Sung at every NSS orientation, Republic Day parade, and 7-day Special Camp inaugural.
              </p>
            </div>
            <audio
              controls
              preload="none"
              src="/media/uthe-samaj.mp3"
              className="w-full max-w-md"
            />
          </div>
        </div>

        {/* Coordinators Directory */}
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#b91c1c]">
            Leadership & Regional Desks
          </p>
          <h2 className="mt-1 font-serif text-3xl font-bold text-[#0b2247]">
            Coordinators & Contact Directory
          </h2>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            {(siteConfig?.coordinators || []).map((c, idx) => (
              <article
                key={`${c.name}-${idx}`}
                className="kinetic-card rounded-3xl border border-slate-200 bg-white p-7 shadow-md"
              >
                <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                  {c.region}
                </span>
                <h3 className="mt-3 font-serif text-2xl font-bold text-[#0b2247]">{c.name}</h3>
                <p className="text-base font-bold text-[#b91c1c]">{c.role}</p>
                <div className="mt-4 space-y-2 text-sm text-slate-700">
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="text-[#0b2247]" /> {c.institution}
                  </p>
                  <p className="flex items-center gap-2">
                    <Mail size={16} className="text-[#0b2247]" /> {c.email}
                  </p>
                  <p className="flex items-center gap-2">
                    <Phone size={16} className="text-[#0b2247]" /> {c.phone}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
