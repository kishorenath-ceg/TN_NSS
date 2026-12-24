import { Outlet, Route, Routes } from 'react-router-dom'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { PortalProvider } from './context/PortalContext'
import { AboutPublicPage } from './pages/AboutPublicPage'
import { ActivitiesShowcasePage } from './pages/ActivitiesShowcasePage'
import { CampusBranchPage } from './pages/CampusBranchPage'
import { DownloadsPublicPage } from './pages/DownloadsPublicPage'
import { GalleryPublicPage } from './pages/GalleryPublicPage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { MasterDashboardPage } from './pages/MasterDashboardPage'
import { NewsPublicPage } from './pages/NewsPublicPage'
import { SpecialCampsPublicPage } from './pages/SpecialCampsPublicPage'
import { UnitDashboardPage } from './pages/UnitDashboardPage'
import { UnitsDirectoryPage } from './pages/UnitsDirectoryPage'

function PortalLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fcfbf7]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

export function App() {
  return (
    <PortalProvider>
      <Routes>
        <Route element={<PortalLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/campus/:slug" element={<CampusBranchPage />} />
          <Route path="/units" element={<UnitsDirectoryPage />} />
          <Route path="/activities" element={<ActivitiesShowcasePage />} />
          <Route path="/camps" element={<SpecialCampsPublicPage />} />
          <Route path="/news" element={<NewsPublicPage />} />
          <Route path="/gallery" element={<GalleryPublicPage />} />
          <Route path="/downloads" element={<DownloadsPublicPage />} />
          <Route path="/about" element={<AboutPublicPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/unit-dashboard" element={<UnitDashboardPage />} />
          <Route path="/master" element={<MasterDashboardPage />} />
          <Route path="*" element={<HomePage />} />
        </Route>
      </Routes>
    </PortalProvider>
  )
}

export default App
