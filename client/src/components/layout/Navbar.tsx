import { LogIn, Menu, ShieldCheck, UserCheck, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { usePortal } from '../../context/PortalContext'

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Campuses', to: '/campus/ceg' },
  { label: 'Units', to: '/units' },
  { label: 'Activities', to: '/activities' },
  { label: 'Camps', to: '/camps' },
  { label: 'News', to: '/news' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Forms', to: '/downloads' },
  { label: 'About', to: '/about' },
]

export function Navbar() {
  const [open, setOpen] = useState(false)
  const { user, siteConfig } = usePortal()

  const ctaTarget =
    user?.role === 'master'
      ? '/master'
      : user?.role === 'unit'
        ? '/unit-dashboard'
        : '/login'

  const ctaLabel =
    user?.role === 'master'
      ? 'Master Console'
      : user?.role === 'unit'
        ? `Unit ${user.unitCode}`
        : 'PO / Master Login'

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      {/* Institutional Affiliation Strip */}
      <div className="border-b border-[#8b1e24] bg-[#0f294a] text-slate-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
          <p className="font-medium tracking-wide">
            Government of India · Ministry of Youth Affairs &amp; Sports · State NSS Cell, Anna University
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            <span>{siteConfig?.footerContact?.email || 'nss@annauniv.edu'}</span>
            <span>|</span>
            <Link to="/downloads" className="font-semibold text-amber-300 hover:underline">
              Blank Templates &amp; Forms
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation Header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-[82px] max-w-7xl items-center justify-between gap-2.5 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <img
              src="/media/nss-logo.jpg"
              alt="National Service Scheme Emblem"
              className="h-12 w-12 rounded-full object-cover sm:h-14 sm:w-14"
            />
            <img
              src="/media/anna-univ-logo.png"
              alt="Anna University Crest"
              className="h-12 w-12 object-contain sm:h-14 sm:w-14"
            />
            <div className="leading-tight">
              <p className="font-serif text-base font-bold tracking-tight text-[#0f294a] sm:text-lg">
                National Service Scheme
              </p>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#8b1e24]">
                Anna University · 400 Units
              </p>
            </div>
          </Link>

          <nav aria-label="Primary navigation" className="hidden lg:block">
            <ul className="flex items-center gap-0.5">
              {navItems.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `border-b-2 px-2 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'border-[#8b1e24] text-[#8b1e24]'
                          : 'border-transparent text-slate-700 hover:border-slate-300 hover:text-[#0f294a]'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              to={ctaTarget}
              className="inline-flex items-center gap-2 rounded-md bg-[#8b1e24] px-4 py-2.5 text-sm font-bold whitespace-nowrap text-white transition hover:bg-[#70151b]"
            >
              {user?.role === 'master' ? (
                <ShieldCheck size={16} />
              ) : user?.role === 'unit' ? (
                <UserCheck size={16} />
              ) : (
                <LogIn size={16} />
              )}
              {ctaLabel}
            </Link>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-md border border-slate-300 p-2 text-[#0f294a] lg:hidden"
            >
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-b border-slate-200 bg-white px-4 py-4 shadow-md lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-md border px-3 py-2 text-sm font-semibold ${
                    isActive
                      ? 'border-[#8b1e24] bg-[#8b1e24]/5 text-[#8b1e24]'
                      : 'border-slate-200 text-slate-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
