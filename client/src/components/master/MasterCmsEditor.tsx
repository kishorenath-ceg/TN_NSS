import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  ImagePlus,
  Newspaper,
  Plus,
  Save,
  Settings,
  Trash2,
  Users,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { FilePickerButton } from '../ui/FilePickerButton'
import { usePortal } from '../../context/PortalContext'
import { apiRequest } from '../../lib/api'
import type { NewsItem, SiteConfig } from '../../types/portal'

type CmsSubTab = 'hero' | 'cards' | 'news' | 'gallery'

export function MasterCmsEditor({ onNotify }: { onNotify: (msg: string) => void }) {
  const { siteConfig, refreshPublicData } = usePortal()
  const [subTab, setSubTab] = useState<CmsSubTab>('hero')
  const [cfg, setCfg] = useState<SiteConfig | null>(siteConfig)
  const [newsItems, setNewsItems] = useState<NewsItem[]>([])
  const [saving, setSaving] = useState(false)
  const [cmsError, setCmsError] = useState('')

  // News Create / Edit state
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null)
  const [newsForm, setNewsForm] = useState({
    title: '',
    tamilTitle: '',
    category: 'Announcement' as NewsItem['category'],
    summary: '',
    body: '',
    cardColor: 'terracotta' as NewsItem['cardColor'],
    pinned: false,
  })

  // Gallery upload state
  const [newGallery, setNewGallery] = useState({
    title: '',
    category: 'Blood Donation',
    region: 'Chennai',
    dateLabel: 'Dec 2026',
  })
  const [galleryFiles, setGalleryFiles] = useState<File[]>([])

  useEffect(() => {
    if (siteConfig) {
      setCfg(JSON.parse(JSON.stringify(siteConfig)) as SiteConfig)
    } else {
      void refreshPublicData()
    }
  }, [siteConfig, refreshPublicData])

  const loadNews = async () => {
    try {
      const items = await apiRequest<NewsItem[]>('/api/master/cms/news')
      setNewsItems(items)
    } catch (err) {
      setCmsError(err instanceof Error ? err.message : 'Unable to load news items')
    }
  }

  useEffect(() => {
    void loadNews()
  }, [])

  const saveConfig = async (nextCfg?: SiteConfig) => {
    const payload = nextCfg || cfg
    if (!payload) return
    setSaving(true)
    setCmsError('')
    try {
      const saved = await apiRequest<SiteConfig>('/api/master/cms/site-config', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setCfg(JSON.parse(JSON.stringify(saved)) as SiteConfig)
      await refreshPublicData()
      onNotify('Public website updated live! Switch to Home or open preview to see changes.')
    } catch (err) {
      setCmsError(err instanceof Error ? err.message : 'Failed to save CMS settings')
    } finally {
      setSaving(false)
    }
  }

  const handleSaveForm = (e: FormEvent) => {
    e.preventDefault()
    void saveConfig()
  }

  const submitNews = async (e: FormEvent) => {
    e.preventDefault()
    setCmsError('')
    try {
      if (editingNewsId) {
        await apiRequest(`/api/master/cms/news/${editingNewsId}`, {
          method: 'PUT',
          body: JSON.stringify({ ...newsForm, isPublished: true }),
        })
        onNotify('News circular updated live!')
      } else {
        await apiRequest('/api/master/cms/news', {
          method: 'POST',
          body: JSON.stringify({ ...newsForm, isPublished: true }),
        })
        onNotify('News circular published live!')
      }
      setEditingNewsId(null)
      setNewsForm({
        title: '',
        tamilTitle: '',
        category: 'Announcement',
        summary: '',
        body: '',
        cardColor: 'white',
        pinned: false,
      })
      await loadNews()
      await refreshPublicData()
    } catch (err) {
      setCmsError(err instanceof Error ? err.message : 'Failed to save news update')
    }
  }

  const startEditNews = (item: NewsItem) => {
    setEditingNewsId(item._id)
    setNewsForm({
      title: item.title,
      tamilTitle: item.tamilTitle || '',
      category: item.category,
      summary: item.summary,
      body: item.body || item.summary,
      cardColor: item.cardColor,
      pinned: item.pinned,
    })
  }

  const deleteNews = async (id: string) => {
    await apiRequest(`/api/master/cms/news/${id}`, { method: 'DELETE' })
    await loadNews()
    await refreshPublicData()
    onNotify('News item deleted.')
  }

  const uploadGalleryPhoto = async (e: FormEvent) => {
    e.preventDefault()
    if (!cfg || !galleryFiles[0]) return
    setCmsError('')
    try {
      const fd = new FormData()
      fd.append('file', galleryFiles[0])
      const uploaded = await apiRequest<{ url: string }>('/api/master/cms/upload', {
        method: 'POST',
        body: fd,
      })
      const nextCfg: SiteConfig = {
        ...cfg,
        galleryItems: [
          {
            id: `gal-${Date.now()}`,
            ...newGallery,
            imageUrl: uploaded.url,
            featured: true,
          },
          ...cfg.galleryItems,
        ],
      }
      setGalleryFiles([])
      setNewGallery({ title: '', category: 'Blood Donation', region: 'Chennai', dateLabel: 'Dec 2026' })
      await saveConfig(nextCfg)
    } catch (err) {
      setCmsError(err instanceof Error ? err.message : 'Gallery upload failed')
    }
  }

  const removeGalleryItem = async (id: string) => {
    if (!cfg) return
    const nextCfg: SiteConfig = {
      ...cfg,
      galleryItems: cfg.galleryItems.filter((g) => g.id !== id),
    }
    await saveConfig(nextCfg)
  }

  if (!cfg) {
    return (
      <div className="rounded-3xl bg-white p-10 text-center text-base font-bold text-[#0b2247] shadow">
        Loading Public CMS Studio...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-amber-200 bg-amber-50 p-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-[#b91c1c]">
            No-Code Visual Public Page Studio
          </p>
          <h2 className="font-serif text-3xl font-bold text-[#0b2247]">
            Edit Public Website Without Writing Code
          </h2>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b]"
          >
            View Live Public Page →
          </Link>
          <Link
            to="/"
            target="_blank"
            className="inline-flex items-center gap-2 rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#133262]"
          >
            Open New Tab <ExternalLink size={15} />
          </Link>
        </div>
      </div>

      {cmsError && (
        <div className="rounded-2xl border border-red-300 bg-red-50 px-4 py-3 text-base font-bold text-red-800">
          {cmsError}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2 rounded-3xl border border-slate-200 bg-white p-2.5 shadow-sm">
        {[
          { id: 'hero', label: 'Hero, Showcase, Footer & Toggles', icon: Settings },
          { id: 'cards', label: 'Highlight Cards, Themes & Coordinators', icon: Users },
          { id: 'news', label: `News & Circulars (${newsItems.length})`, icon: Newspaper },
          { id: 'gallery', label: `Gallery & Forms (${cfg.galleryItems.length})`, icon: ImagePlus },
        ].map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id as CmsSubTab)}
              className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition ${
                subTab === item.id
                  ? 'bg-[#0b2247] text-white shadow'
                  : 'text-[#0b2247] hover:bg-slate-100'
              }`}
            >
              <Icon size={16} /> {item.label}
            </button>
          )
        })}
      </div>

      {/* SUB-TAB 1: HERO, SHOWCASE, FOOTER */}
      {subTab === 'hero' && (
        <form onSubmit={handleSaveForm} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
              Hero Section, Mission & Footer Contact
            </h3>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b]"
            >
              <Save size={16} /> {saving ? 'Publishing...' : 'Publish Changes Live'}
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Main Hero Headline</label>
              <input
                value={cfg.heroTitle}
                onChange={(e) => setCfg({ ...cfg, heroTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Tamil Subtitle</label>
              <input
                value={cfg.heroTamilTitle}
                onChange={(e) => setCfg({ ...cfg, heroTamilTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Hero Subtitle</label>
              <input
                value={cfg.heroSubtitle}
                onChange={(e) => setCfg({ ...cfg, heroSubtitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Announcement Banner Pill</label>
              <input
                value={cfg.announcementPill}
                onChange={(e) => setCfg({ ...cfg, announcementPill: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Dark Showcase Title</label>
              <input
                value={cfg.showcaseTitle}
                onChange={(e) => setCfg({ ...cfg, showcaseTitle: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Mission Heading</label>
              <input
                value={cfg.missionHeading}
                onChange={(e) => setCfg({ ...cfg, missionHeading: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div className="md:col-span-2">
              <label className="text-sm font-bold text-[#0b2247]">Mission Description</label>
              <textarea
                rows={2}
                value={cfg.missionParagraph}
                onChange={(e) => setCfg({ ...cfg, missionParagraph: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Public Office Email</label>
              <input
                value={cfg.footerContact.email}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    footerContact: { ...cfg.footerContact, email: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
            <div>
              <label className="text-sm font-bold text-[#0b2247]">Public Office Phone</label>
              <input
                value={cfg.footerContact.phone}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    footerContact: { ...cfg.footerContact, phone: e.target.value },
                  })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-2xl bg-slate-100 p-4 text-base font-bold text-[#0b2247]">
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={cfg.themeSettings.showSongPlayer}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    themeSettings: { ...cfg.themeSettings, showSongPlayer: e.target.checked },
                  })
                }
              />
              Show NSS Song Player
            </label>
            <label className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={cfg.themeSettings.showTamilHeadings}
                onChange={(e) =>
                  setCfg({
                    ...cfg,
                    themeSettings: { ...cfg.themeSettings, showTamilHeadings: e.target.checked },
                  })
                }
              />
              Show Bilingual Tamil Headings
            </label>
          </div>
        </form>
      )}

      {/* SUB-TAB 2: HIGHLIGHT CARDS, THEMES & COORDINATORS */}
      {subTab === 'cards' && (
        <form onSubmit={handleSaveForm} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
              Highlight Cards, Annual Themes & Coordinators
            </h3>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-full bg-[#b91c1c] px-6 py-2.5 text-sm font-bold text-white"
            >
              <Save size={16} /> Publish Cards & Coordinators
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {cfg.highlightCards.map((card, idx) => (
              <div key={idx} className="space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <label className="text-xs font-bold uppercase text-[#b91c1c]">
                  Card {idx + 1} Badge
                </label>
                <input
                  value={card.badge}
                  onChange={(e) => {
                    const next = [...cfg.highlightCards]
                    next[idx] = { ...next[idx], badge: e.target.value }
                    setCfg({ ...cfg, highlightCards: next })
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold"
                />
                <input
                  value={card.title}
                  onChange={(e) => {
                    const next = [...cfg.highlightCards]
                    next[idx] = { ...next[idx], title: e.target.value }
                    setCfg({ ...cfg, highlightCards: next })
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base font-bold"
                />
                <textarea
                  rows={3}
                  value={card.description}
                  onChange={(e) => {
                    const next = [...cfg.highlightCards]
                    next[idx] = { ...next[idx], description: e.target.value }
                    setCfg({ ...cfg, highlightCards: next })
                  }}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            ))}
          </div>

          <div>
            <h4 className="font-serif text-xl font-bold text-[#0b2247]">
              Regional & State Coordinators ({cfg.coordinators.length})
            </h4>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {cfg.coordinators.map((coord, idx) => (
                <div key={idx} className="grid gap-2.5 rounded-2xl border border-slate-200 p-4 sm:grid-cols-2">
                  <input
                    value={coord.name}
                    placeholder="Name"
                    onChange={(e) => {
                      const next = [...cfg.coordinators]
                      next[idx] = { ...next[idx], name: e.target.value }
                      setCfg({ ...cfg, coordinators: next })
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold"
                  />
                  <input
                    value={coord.role}
                    placeholder="Role"
                    onChange={(e) => {
                      const next = [...cfg.coordinators]
                      next[idx] = { ...next[idx], role: e.target.value }
                      setCfg({ ...cfg, coordinators: next })
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    value={coord.email}
                    placeholder="Email"
                    onChange={(e) => {
                      const next = [...cfg.coordinators]
                      next[idx] = { ...next[idx], email: e.target.value }
                      setCfg({ ...cfg, coordinators: next })
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    value={coord.phone}
                    placeholder="Phone"
                    onChange={(e) => {
                      const next = [...cfg.coordinators]
                      next[idx] = { ...next[idx], phone: e.target.value }
                      setCfg({ ...cfg, coordinators: next })
                    }}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>
        </form>
      )}

      {/* SUB-TAB 3: NEWS & CIRCULARS (CREATE + EDIT + DELETE) */}
      {subTab === 'news' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={submitNews} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md lg:col-span-5">
            <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
              {editingNewsId ? 'Edit Published Update' : 'Publish News / Circular'}
            </h3>
            <div className="mt-4 space-y-3">
              <input
                required
                placeholder="Headline *"
                value={newsForm.title}
                onChange={(e) => setNewsForm({ ...newsForm, title: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
              <input
                placeholder="Tamil Headline (optional)"
                value={newsForm.tamilTitle}
                onChange={(e) => setNewsForm({ ...newsForm, tamilTitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newsForm.category}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, category: e.target.value as NewsItem['category'] })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="Announcement">Announcement</option>
                  <option value="Circular">Circular</option>
                  <option value="Camp Update">Camp Update</option>
                  <option value="Event Update">Event Update</option>
                  <option value="Press Release">Press Release</option>
                </select>
                <select
                  value={newsForm.cardColor}
                  onChange={(e) =>
                    setNewsForm({ ...newsForm, cardColor: e.target.value as NewsItem['cardColor'] })
                  }
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-semibold"
                >
                  <option value="terracotta">Crimson Card</option>
                  <option value="white">Ivory/White Card</option>
                  <option value="forest">Royal Navy Card</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Summary text..."
                value={newsForm.summary}
                onChange={(e) => setNewsForm({ ...newsForm, summary: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
              <label className="flex items-center gap-2 text-sm font-bold text-[#0b2247]">
                <input
                  type="checkbox"
                  checked={newsForm.pinned}
                  onChange={(e) => setNewsForm({ ...newsForm, pinned: e.target.checked })}
                />
                Pin to top of homepage
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#0b2247] py-3 text-sm font-bold text-white hover:bg-[#b91c1c]"
                >
                  {editingNewsId ? <CheckCircle2 size={16} /> : <Plus size={16} />}
                  {editingNewsId ? 'Update Live News' : 'Publish Update Now'}
                </button>
                {editingNewsId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNewsId(null)
                      setNewsForm({
                        title: '',
                        tamilTitle: '',
                        category: 'Announcement',
                        summary: '',
                        body: '',
                        cardColor: 'white',
                        pinned: false,
                      })
                    }}
                    className="rounded-full bg-slate-100 px-4 py-2.5 text-sm font-bold text-[#0b2247]"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {newsItems.map((n) => (
              <article
                key={n._id}
                className="flex items-start justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <span className="rounded-full bg-[#0b2247] px-3 py-1 text-xs font-bold text-white">
                    {n.category} · {n.publishedDate}
                  </span>
                  <h4 className="mt-2 font-serif text-xl font-bold text-[#0b2247]">{n.title}</h4>
                  <p className="mt-1 text-sm text-slate-700">{n.summary}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => startEditNews(n)}
                    className="rounded-lg p-2 text-[#0b2247] hover:bg-slate-100"
                    title="Edit news"
                  >
                    <Edit3 size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteNews(n._id)}
                    className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                    title="Delete news"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: GALLERY & DOWNLOAD FORMS */}
      {subTab === 'gallery' && (
        <div className="space-y-6">
          <form onSubmit={uploadGalleryPhoto} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
            <h3 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#0b2247]">
              <ImagePlus size={22} className="text-[#b91c1c]" /> Upload New Public Gallery Photo
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <input
                required
                placeholder="Photo Caption *"
                value={newGallery.title}
                onChange={(e) => setNewGallery({ ...newGallery, title: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base sm:col-span-2"
              />
              <input
                placeholder="Category (e.g. Blood Donation)"
                value={newGallery.category}
                onChange={(e) => setNewGallery({ ...newGallery, category: e.target.value })}
                className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-base"
              />
              <button
                type="submit"
                disabled={galleryFiles.length === 0}
                className="rounded-xl bg-[#b91c1c] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#991b1b] disabled:opacity-45"
              >
                Upload & Publish Photo
              </button>
              <div className="sm:col-span-2 lg:col-span-4">
                <FilePickerButton
                  label="Choose Gallery Image"
                  accept="image/*"
                  files={galleryFiles}
                  onChange={setGalleryFiles}
                  variant="navy"
                />
              </div>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {cfg.galleryItems.map((g) => (
                <div key={g.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                  <img src={g.imageUrl} alt={g.title} className="h-36 w-full object-cover" />
                  <div className="flex items-center justify-between gap-2 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#0b2247]">{g.title}</p>
                      <p className="text-xs font-semibold text-[#b91c1c]">{g.category}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeGalleryItem(g.id)}
                      className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete photo"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </form>

          {/* Toggle Download Forms */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-2xl font-bold text-[#0b2247]">
                Manage Official Public Download Forms
              </h3>
              <button
                type="button"
                onClick={() => void saveConfig()}
                className="rounded-full bg-[#0b2247] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#133262]"
              >
                Save Forms Visibility
              </button>
            </div>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {cfg.downloadForms.map((f, idx) => (
                <label
                  key={f.id}
                  className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4 text-base"
                >
                  <div>
                    <p className="font-bold text-[#0b2247]">{f.title}</p>
                    <p className="text-xs font-semibold text-[#b91c1c]">{f.category}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={f.enabled}
                    onChange={(e) => {
                      const next = [...cfg.downloadForms]
                      next[idx] = { ...next[idx], enabled: e.target.checked }
                      setCfg({ ...cfg, downloadForms: next })
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
