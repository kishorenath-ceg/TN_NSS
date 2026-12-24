import { useState } from 'react'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'

export function GalleryPublicPage() {
  const { siteConfig } = usePortal()
  const [category, setCategory] = useState('ALL')
  const items = siteConfig?.galleryItems || []

  const categories = ['ALL', ...Array.from(new Set(items.map((i) => i.category)))]
  const visible = items.filter((i) => category === 'ALL' || i.category === category)

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="Visual Chronicles"
        tamilSubtitle="தமிழ்நாடு என்.எஸ்.எஸ் களப்பணி புகைப்படத் தொகுப்பு"
        title="NSS Photo Gallery"
        subtitle="Moments of community service, voluntary blood donation, tree plantation, and special camps curated by the Master Coordinator."
        variant="lamp"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-[#0b2247] p-5 shadow-md">
          <div className="flex flex-wrap gap-2.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${
                  category === cat
                    ? 'bg-[#f59e0b] text-[#0b2247]'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {cat === 'ALL' ? `All (${items.length})` : cat}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((g) => (
            <figure
              key={g.id}
              className="kinetic-card overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-md"
            >
              <img
                src={g.imageUrl}
                alt={g.title}
                className="aspect-[4/3] w-full object-cover"
              />
              <figcaption className="p-6">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#b91c1c]">
                  <span>{g.category}</span>
                  <span>
                    {g.region} · {g.dateLabel}
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-xl font-bold text-[#0b2247]">{g.title}</h3>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  )
}
