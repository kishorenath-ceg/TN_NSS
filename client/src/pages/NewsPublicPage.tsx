import { FileDown, Pin } from 'lucide-react'
import { useState } from 'react'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'

const NEWS_CATEGORIES = [
  'ALL',
  'Announcement',
  'Circular',
  'Camp Update',
  'Event Update',
  'Press Release',
]

export function NewsPublicPage() {
  const { news } = usePortal()
  const [cat, setCat] = useState('ALL')

  const filtered = news.filter((n) => cat === 'ALL' || n.category === cat)

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="Official Announcements"
        tamilSubtitle="சுற்றறிக்கைகள் மற்றும் முக்கிய அறிவிப்புகள்"
        title="News & Circulars"
        subtitle="Real-time updates, camp schedules, and directives published directly by the State NSS Master Coordinator."
        variant="scroll"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-2.5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          {NEWS_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                cat === c
                  ? 'bg-[#b91c1c] text-white shadow'
                  : 'bg-slate-100 text-[#0b2247] hover:bg-slate-200'
              }`}
            >
              {c === 'ALL' ? 'All Updates' : c}
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {filtered.map((item) => (
            <article
              key={item._id}
              className="kinetic-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                    {item.category}
                  </span>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-600">
                    {item.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#b91c1c] px-3 py-0.5 text-xs font-bold text-white">
                        <Pin size={12} /> Pinned
                      </span>
                    )}
                    <span>{item.publishedDate}</span>
                  </div>
                </div>

                <h3 className="mt-4 font-serif text-2xl font-bold text-[#0b2247]">{item.title}</h3>
                {item.tamilTitle && (
                  <p className="mt-1.5 text-base font-bold text-[#b91c1c]">{item.tamilTitle}</p>
                )}
                <p className="mt-3 text-base leading-relaxed text-slate-700">
                  {item.body || item.summary}
                </p>
              </div>

              {item.attachmentUrl && (
                <div className="mt-6 border-t border-slate-100 pt-4">
                  <a
                    href={item.attachmentUrl}
                    download
                    className="inline-flex items-center gap-2 rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#b91c1c]"
                  >
                    <FileDown size={16} /> Download Circular / Attachment
                  </a>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
