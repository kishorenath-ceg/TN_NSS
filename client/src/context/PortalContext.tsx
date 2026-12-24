import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { apiRequest, clearAuthSession, getStoredToken, saveAuthSession } from '../lib/api'
import type { AuthUser, CampusBranch, NewsItem, NssUnit, PublicStats, SiteConfig } from '../types/portal'

interface PortalContextValue {
  siteConfig: SiteConfig | null
  stats: PublicStats | null
  news: NewsItem[]
  campuses: CampusBranch[]
  user: AuthUser | null
  unit: NssUnit | null
  authLoading: boolean
  publicLoading: boolean
  refreshPublicData: () => Promise<void>
  login: (identifier: string, password: string) => Promise<{ user: AuthUser; unit: NssUnit | null }>
  logout: () => void
  refreshAuth: () => Promise<void>
}

const PortalContext = createContext<PortalContextValue | null>(null)

export function PortalProvider({ children }: { children: ReactNode }) {
  const [siteConfig, setSiteConfig] = useState<SiteConfig | null>(null)
  const [stats, setStats] = useState<PublicStats | null>(null)
  const [news, setNews] = useState<NewsItem[]>([])
  const [campuses, setCampuses] = useState<CampusBranch[]>([])
  const [user, setUser] = useState<AuthUser | null>(null)
  const [unit, setUnit] = useState<NssUnit | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [publicLoading, setPublicLoading] = useState(true)

  const refreshPublicData = useCallback(async () => {
    setPublicLoading(true)
    try {
      const stamp = Date.now()
      const [cfg, st, nw, cp] = await Promise.all([
        apiRequest<SiteConfig>(`/api/public/site-config?_t=${stamp}`),
        apiRequest<PublicStats>(`/api/public/stats?_t=${stamp}`),
        apiRequest<NewsItem[]>(`/api/public/news?_t=${stamp}`),
        apiRequest<CampusBranch[]>(`/api/public/campuses?_t=${stamp}`),
      ])
      setSiteConfig(cfg)
      setStats(st)
      setNews(nw)
      setCampuses(cp)
    } catch (err) {
      console.error('Failed to load public portal data:', err)
    } finally {
      setPublicLoading(false)
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    const token = getStoredToken()
    if (!token) {
      setUser(null)
      setUnit(null)
      setAuthLoading(false)
      return
    }
    try {
      const res = await apiRequest<{ user: AuthUser; unit: NssUnit | null }>('/api/auth/me')
      setUser(res.user)
      setUnit(res.unit)
    } catch {
      clearAuthSession()
      setUser(null)
      setUnit(null)
    } finally {
      setAuthLoading(false)
    }
  }, [])

  useEffect(() => {
    void refreshPublicData()
    void refreshAuth()
  }, [refreshPublicData, refreshAuth])

  // Auto-sync live CMS changes whenever user switches back to this tab
  useEffect(() => {
    const onFocus = () => {
      void refreshPublicData()
    }
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [refreshPublicData])

  const login = async (identifier: string, password: string) => {
    const res = await apiRequest<{ token: string; user: AuthUser; unit: NssUnit | null }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      },
    )
    saveAuthSession(res.token, res.user)
    setUser(res.user)
    setUnit(res.unit)
    return { user: res.user, unit: res.unit }
  }

  const logout = () => {
    clearAuthSession()
    setUser(null)
    setUnit(null)
  }

  return (
    <PortalContext.Provider
      value={{
        siteConfig,
        stats,
        news,
        campuses,
        user,
        unit,
        authLoading,
        publicLoading,
        refreshPublicData,
        login,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </PortalContext.Provider>
  )
}

export function usePortal() {
  const ctx = useContext(PortalContext)
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider')
  return ctx
}
