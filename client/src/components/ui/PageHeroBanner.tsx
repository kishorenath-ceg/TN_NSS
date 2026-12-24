interface PageHeroBannerProps {
  title: string
  subtitle: string
  tamilSubtitle?: string
  badge?: string
  variant?: 'lamp' | 'camp' | 'scroll'
}

export function PageHeroBanner({
  title,
  subtitle,
  tamilSubtitle,
  badge,
}: PageHeroBannerProps) {
  return (
    <section className="border-b-4 border-[#8b1e24] bg-[#0f294a] text-white">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        {badge && (
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">{badge}</p>
        )}
        {tamilSubtitle && (
          <p className="mt-1.5 text-base font-semibold text-slate-200 sm:text-lg">
            {tamilSubtitle}
          </p>
        )}
        <h1 className="mt-1.5 font-serif text-3xl font-bold leading-tight text-white sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-200 sm:text-lg">
          {subtitle}
        </p>
      </div>
    </section>
  )
}
