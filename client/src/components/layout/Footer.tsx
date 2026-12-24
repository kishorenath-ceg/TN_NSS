import { ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePortal } from '../../context/PortalContext'

export function Footer() {
  const { siteConfig } = usePortal()
  const contact = siteConfig?.footerContact

  return (
    <footer className="border-t-4 border-[#8b1e24] bg-[#0f294a] text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex items-center gap-4">
              <img
                src="/media/nss-logo.jpg"
                alt="NSS Emblem"
                className="h-16 w-16 rounded-full border-2 border-white/80 object-cover"
              />
              <img
                src="/media/anna-univ-logo.png"
                alt="Anna University Crest"
                className="h-16 w-16 rounded-full bg-white p-1 object-contain"
              />
              <div>
                <p className="font-serif text-xl font-bold text-white">
                  Anna University NSS Cell
                </p>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Tamil Nadu · 400 NSS Units
                </p>
              </div>
            </div>

            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              Coordinating 400 NSS units across 292+ colleges in Chennai, Coimbatore,
              Tiruchirappalli, Tirunelveli, and Madurai regions.
            </p>
          </div>

          <div className="lg:col-span-4">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
              Directory &amp; Portal Links
            </p>
            <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-200">
              <Link to="/campus/ceg" className="hover:text-amber-300">CEG / MIT / SAP / ACET</Link>
              <Link to="/units" className="hover:text-amber-300">400 Units Directory</Link>
              <Link to="/activities" className="hover:text-amber-300">Verified Activities</Link>
              <Link to="/camps" className="hover:text-amber-300">Special Camps</Link>
              <Link to="/news" className="hover:text-amber-300">News &amp; Circulars</Link>
              <Link to="/gallery" className="hover:text-amber-300">Photo Gallery</Link>
              <Link to="/downloads" className="hover:text-amber-300">Official Forms</Link>
              <Link to="/login" className="font-bold text-amber-300 hover:underline">
                PO / Master Login
              </Link>
            </div>
          </div>

          <div className="lg:col-span-3">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">
              NSS Cell Office
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-200">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="mt-0.5 shrink-0 text-amber-300" />
                <span>
                  {contact?.address ||
                    'NSS Cell, Anna University, Sardar Patel Road, Guindy, Chennai – 600 025'}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="shrink-0 text-amber-300" />
                <span>{contact?.email || 'nss@annauniv.edu'}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="shrink-0 text-amber-300" />
                <span>{contact?.phone || '+91 44 2235 7000'}</span>
              </li>
            </ul>
            {contact?.mapUrl && (
              <a
                href={contact.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-amber-300 underline underline-offset-4 hover:text-white"
              >
                Open Campus Map <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-5 text-xs text-slate-400 sm:flex sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Anna University NSS Cell · Tamil Nadu State Portal</p>
          <p>Not Me, But You · சேவா பரமோ தர்மஃ</p>
        </div>
      </div>
    </footer>
  )
}
