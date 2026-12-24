import { Calendar, MapPin, Search, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { apiRequest } from '../lib/api'
import type { ActivityReport } from '../types/portal'

const CATEGORIES = [
  'ALL',
  'Blood Donation',
  'Tree Plantation',
  'Village Outreach',
  'Cleanliness Drive',
  'Digital Literacy',
  'Health Awareness',
  'Special Camp',
]

export function ActivitiesShowcasePage() {
  const [category, setCategory] = useState('ALL')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState<ActivityReport[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    const params = new URLSearchParams()
    if (category !== 'ALL') params.set('category', category)
    if (search.trim()) params.set('search', search.trim())
    apiRequest<ActivityReport[]>(`/api/public/activities?${params.toString()}`)
      .then(setItems)
      .finally(() => setLoading(false))
  }, [category, search])

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="Verified Community Impact"
        tamilSubtitle="சமூக நலப் பணிகள் மற்றும் இரத்ததான முகாம்கள்"
        title="NSS Activities & Outreach"
        subtitle="Master-verified Blood Donation drives, Miyawaki plantations, Swachhata campaigns, and Digital Literacy workshops across Tamil Nadu."
        variant="camp"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
          <div className="flex flex-wrap gap-2.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  category === cat
                    ? 'bg-[#b91c1c] text-white shadow'
                    : 'bg-slate-100 text-[#0b2247] hover:bg-slate-200'
                }`}
              >
                {cat === 'ALL' ? 'All Themes' : cat}
              </button>
            ))}
          </div>

          <div className="relative mt-5">
            <Search size={18} className="absolute top-3.5 left-4 text-[#0b2247]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter verified events by keyword (e.g., blood, chennai, saplings)..."
              className="w-full rounded-full border border-slate-300 bg-slate-50 py-3 pr-4 pl-11 text-base outline-none focus:border-[#0b2247]"
            />
          </div>
        </div>

        {loading ? (
          <p className="py-16 text-center text-base font-bold text-[#0b2247]">
            Loading verified activities...
          </p>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {items.map((act) => (
              <article
                key={act._id}
                className="kinetic-card overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md"
              >
                <div className="relative h-56 bg-slate-100">
                  <img
                    src={act.photoUrls[0] || '/media/camp-volunteers.jpg'}
                    alt={act.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                    {act.category}
                  </span>
                  {act.bloodUnitsCollected > 0 && (
                    <span className="absolute top-3 right-3 rounded-full bg-[#b91c1c] px-3.5 py-1 text-xs font-bold text-white">
                      {act.bloodUnitsCollected} Blood Units
                    </span>
                  )}
                </div>

                <div className="p-6">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#b91c1c]">
                    {act.region} · Unit {act.unitCode}
                  </p>
                  <h3 className="mt-1.5 font-serif text-2xl font-bold text-[#0b2247]">
                    {act.title}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-slate-600">{act.collegeName}</p>
                  <p className="mt-3 text-base leading-relaxed text-slate-700">{act.description}</p>
                  <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-100 pt-3.5 text-sm font-semibold text-[#0b2247]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={15} className="text-[#b91c1c]" /> {act.eventDate}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Users size={15} className="text-[#b91c1c]" /> {act.participantsCount}{' '}
                      Participants
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin size={15} className="text-[#b91c1c]" /> {act.district}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
