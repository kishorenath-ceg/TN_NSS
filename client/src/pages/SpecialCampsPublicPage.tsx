import { Calendar, CheckCircle2, MapPin, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { apiRequest } from '../lib/api'
import type { SpecialCamp } from '../types/portal'

export function SpecialCampsPublicPage() {
  const [camps, setCamps] = useState<SpecialCamp[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiRequest<SpecialCamp[]>('/api/public/camps')
      .then(setCamps)
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="7-Day Adopted Village Camps"
        tamilSubtitle="தத்தெடுக்கப்பட்ட கிராமங்களில் 7 நாள் சிறப்பு முகாம்கள்"
        title="NSS Special Camps"
        subtitle="Master-verified 7-day residential camps focused on Digital Literacy, My Bharat, Rural Health, and Village Infrastructure."
        variant="camp"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        {loading ? (
          <p className="py-16 text-center text-base font-bold text-[#0b2247]">
            Loading verified special camps...
          </p>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {camps.map((c) => (
              <article
                key={c._id}
                className="kinetic-card rounded-3xl border border-slate-200 bg-white p-7 shadow-md"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                    {c.region} Region · Unit {c.unitCode}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-bold text-emerald-800">
                    <CheckCircle2 size={14} /> Master Verified
                  </span>
                </div>

                <h3 className="mt-4 font-serif text-2xl font-bold text-[#0b2247]">
                  {c.adoptedVillage}
                </h3>
                <p className="mt-1 text-base font-bold text-[#b91c1c]">{c.collegeName}</p>
                <p className="mt-3 rounded-2xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247]">
                  Theme: {c.theme}
                </p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 text-sm text-slate-700 sm:grid-cols-3">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Calendar size={15} className="text-[#b91c1c]" /> {c.startDate} to {c.endDate}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Users size={15} className="text-[#b91c1c]" /> {c.plannedCampers} Campers
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <MapPin size={15} className="text-[#b91c1c]" /> {c.district}
                  </span>
                </div>

                {c.plannedActivities.length > 0 && (
                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                    {c.plannedActivities.map((act, idx) => (
                      <li key={idx} className="flex justify-between">
                        <span className="font-semibold text-[#0b2247]">• {act.title}</span>
                        <span className="font-bold text-[#b91c1c]">
                          {act.beneficiaries} Beneficiaries
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
