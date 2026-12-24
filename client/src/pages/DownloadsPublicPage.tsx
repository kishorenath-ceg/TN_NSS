import { Award, Download, FileSpreadsheet, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeroBanner } from '../components/ui/PageHeroBanner'
import { usePortal } from '../context/PortalContext'

export function DownloadsPublicPage() {
  const { siteConfig } = usePortal()
  const forms = (siteConfig?.downloadForms || []).filter((f) => f.enabled)

  return (
    <div className="pb-16">
      <PageHeroBanner
        badge="Forms & Proformas"
        tamilSubtitle="அதிகாரப்பூர்வ படிவங்கள் மற்றும் வழிகாட்டுதல்கள்"
        title="Official Forms & Circulars"
        subtitle="Download blank NSS templates for Volunteer Enrollment, Special Camp Proposals, UC Reports, and PFMS Stamped Receipts, then fill and upload inside your Unit Portal."
        variant="scroll"
      />

      <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {forms.map((form) => (
            <article
              key={form.id}
              className="kinetic-card flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#0b2247] px-3.5 py-1 text-xs font-bold text-white">
                    {form.category}
                  </span>
                  {form.fileUrl.endsWith('.xlsx') ? (
                    <FileSpreadsheet className="text-[#0b2247]" size={24} />
                  ) : (
                    <FileText className="text-[#b91c1c]" size={24} />
                  )}
                </div>
                <h3 className="mt-4 font-serif text-2xl font-bold text-[#0b2247]">
                  {form.title}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-slate-700">{form.description}</p>
              </div>

              <div className="mt-6 flex flex-col gap-2.5">
                <a
                  href={form.fileUrl}
                  download
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#b91c1c] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#991b1b]"
                >
                  <Download size={16} /> Download Blank Template
                </a>
                {form.id === 'form-volunteers' && (
                  <a
                    href="/api/public/sample-volunteers-excel.xlsx"
                    download
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0b2247] px-4 py-2.5 text-sm font-bold text-[#fbbf24] transition hover:bg-[#133468]"
                  >
                    <FileSpreadsheet size={16} /> Download Sample Filled Excel (.xlsx)
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>

        {/* Certificate Specimen Showcase */}
        <div className="mt-14 overflow-hidden rounded-[32px] bg-[#0b2247] p-5 shadow-2xl sm:p-7">
          <div className="grid items-center gap-8 rounded-[24px] border border-white/15 bg-[#081935]/70 p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <img
                src="/media/certificate-template.jpeg"
                alt="Official Anna University NSS Certificate Template"
                className="w-full rounded-2xl border-4 border-[#f59e0b] shadow-xl"
              />
            </div>
            <div className="text-white lg:col-span-6">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#f59e0b] px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0b2247]">
                <Award size={15} /> Automated E-Certificate Engine
              </span>
              <h2 className="mt-4 font-serif text-3xl font-bold sm:text-4xl">
                Official Anna University NSS Volunteer Certificates
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-200">
                Once a Unit uploads its Special Camp proposal and Volunteer Enrolment Roster, and
                the Master Coordinator verifies the record, individual and bulk certificates with
                unique sequential numbers (202600001 onwards) matching this exact format are
                unlocked for download by both the Programme Officer and Master Coordinator.
              </p>
              <Link
                to="/login"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-6 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#991b1b]"
              >
                Sign in to Upload or Download Certificates
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
