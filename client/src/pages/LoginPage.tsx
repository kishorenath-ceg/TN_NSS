import { Building2, KeyRound, Lock, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { usePortal } from '../context/PortalContext'

const QUICK_UNITS = [
  { code: '202411001', label: 'CEG Unit-1 (Chennai)' },
  { code: '202411002', label: 'CEG Unit-2 (Chennai)' },
  { code: '202412001', label: 'AU Coimbatore Unit-1' },
  { code: '202413001', label: 'BIT Trichy Unit-1' },
  { code: '202414001', label: 'AU Tirunelveli Unit-1' },
  { code: '202415004', label: 'GCE Madurai / Dindigul' },
]

export function LoginPage() {
  const { login } = usePortal()
  const navigate = useNavigate()
  const [roleTab, setRoleTab] = useState<'unit' | 'master'>('unit')
  const [identifier, setIdentifier] = useState('202411001')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const selectTab = (tab: 'unit' | 'master') => {
    setRoleTab(tab)
    setError('')
    setPassword('')
    if (tab === 'master') {
      setIdentifier('coordinator@nss-annauniv.edu.in')
    } else {
      setIdentifier('202411001')
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await login(identifier.trim(), password)
      if (res.user.role === 'master') {
        navigate('/master', { replace: true })
      } else {
        navigate('/unit-dashboard', { replace: true })
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#fcfbf7] px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl md:grid-cols-12">
          {/* Left Heritage Panel */}
          <div className="flex flex-col justify-between bg-gradient-to-br from-[#0b2247] to-[#133468] p-8 text-white md:col-span-5">
            <div>
              <div className="flex items-center gap-4">
                <img
                  src="/media/nss-logo.jpg"
                  alt="NSS Logo"
                  className="h-16 w-16 rounded-full border-2 border-[#f59e0b] object-cover shadow"
                />
                <img
                  src="/media/anna-univ-logo.png"
                  alt="Anna University"
                  className="h-16 w-16 rounded-full bg-white p-1 object-contain shadow"
                />
              </div>

              <p className="mt-6 text-xs font-extrabold uppercase tracking-[0.2em] text-[#fbbf24]">
                Two-Role Command Portal
              </p>
              <h1 className="mt-2 font-serif text-3xl font-bold leading-tight">
                Anna University NSS Portal Login
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-200">
                Sign in either as the <strong>Master NSS Coordinator</strong> (full control over
                400 units, verifications, consolidated blood/event reports, and Public CMS) or as
                any of the <strong>400 NSS Unit Programme Officers</strong>.
              </p>
            </div>

            <div className="mt-8 rounded-2xl border border-[#f59e0b]/40 bg-white/10 p-4 text-sm">
              <p className="flex items-center gap-1.5 font-bold text-[#fbbf24]">
                <KeyRound size={15} /> Local Demo Login
              </p>
              <p className="mt-1.5 text-slate-100">
                Configure demo passwords in <code>server/.env</code>. Use the matching password
                for the selected account.
              </p>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-8 md:col-span-7">
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5">
              <button
                type="button"
                onClick={() => selectTab('unit')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                  roleTab === 'unit'
                    ? 'bg-[#b91c1c] text-white shadow'
                    : 'text-[#0b2247] hover:bg-white'
                }`}
              >
                <Building2 size={16} /> 400 Unit PO Login
              </button>
              <button
                type="button"
                onClick={() => selectTab('master')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold transition ${
                  roleTab === 'master'
                    ? 'bg-[#0b2247] text-white shadow'
                    : 'text-[#0b2247] hover:bg-white'
                }`}
              >
                <ShieldCheck size={16} /> Master Coordinator
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-1.5 block text-sm font-bold uppercase tracking-wider text-[#0b2247]">
                  {roleTab === 'master'
                    ? 'Master Coordinator Email'
                    : 'NSS Unit Code (or PO Email)'}
                </label>
                <div className="relative">
                  <KeyRound size={17} className="absolute top-3.5 left-3.5 text-[#0b2247]" />
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      roleTab === 'master'
                        ? 'coordinator@nss-annauniv.edu.in'
                        : 'e.g. 202411001 or po.202411001@nss-annauniv.edu.in'
                    }
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pr-4 pl-10 text-base outline-none focus:border-[#0b2247]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-bold uppercase tracking-wider text-[#0b2247]">
                  Password
                </label>
                <div className="relative">
                  <Lock size={17} className="absolute top-3.5 left-3.5 text-[#0b2247]" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-3 pr-4 pl-10 text-base outline-none focus:border-[#0b2247]"
                  />
                </div>
              </div>

              {roleTab === 'unit' && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#b91c1c]">
                    Quick-pick a sample unit (any of 400 work):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_UNITS.map((qu) => (
                      <button
                        key={qu.code}
                        type="button"
                        onClick={() => {
                          setIdentifier(qu.code)
                        }}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                          identifier === qu.code
                            ? 'bg-[#0b2247] text-white'
                            : 'bg-slate-100 text-[#0b2247] hover:bg-amber-100'
                        }`}
                      >
                        {qu.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {error && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-base font-semibold text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-full bg-[#b91c1c] py-3.5 text-base font-bold uppercase tracking-wider text-white shadow-md transition hover:bg-[#991b1b] disabled:opacity-60"
              >
                {loading
                  ? 'Signing in...'
                  : roleTab === 'master'
                    ? 'Enter Master Coordinator Console'
                    : 'Enter Unit PO Dashboard'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
