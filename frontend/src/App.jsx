import { useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router-dom'
import { BarChart3, ClipboardPlus, Languages, Map as MapIcon, ScanLine, ShieldCheck } from 'lucide-react'
import { DEMO_MODE } from './api.js'
import { LanguageContext, TRANSLATIONS } from './i18n.js'
import ScanPage from './pages/ScanPage.jsx'
import ReportPage from './pages/ReportPage.jsx'
import MapPage from './pages/MapPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'

const STORAGE_KEY = 'khati_lang'

export default function App() {
  const [lang, setLang] = useState(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY) === 'bn' ? 'bn' : 'en'
    } catch {
      return 'en'
    }
  })

  useEffect(() => {
    document.documentElement.lang = lang === 'bn' ? 'bn' : 'en'
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      // Ignore storage errors in restricted environments.
    }
  }, [lang])

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en
  const navigation = [
    { to: '/', label: t.nav.scan, icon: ScanLine, end: true },
    { to: '/report', label: t.nav.report, icon: ClipboardPlus },
    { to: '/map', label: t.nav.map, icon: MapIcon },
    { to: '/dashboard', label: t.nav.dashboard, icon: BarChart3 },
  ]

  function toggleLang() {
    setLang((current) => (current === 'en' ? 'bn' : 'en'))
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      <div className="app-shell">
        <a className="skip-link" href="#main-content">{t.common.skipToContent}</a>
        <header className="site-header">
          <NavLink className="brand" to="/" aria-label="Khati home">
            <span className="brand-mark"><ShieldCheck size={23} strokeWidth={2.2} /></span>
            <span>khati<span className="brand-period">.</span></span>
          </NavLink>
          <nav className="desktop-nav" aria-label="Main navigation">
            {navigation.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <Icon size={17} aria-hidden="true" />{label}
              </NavLink>
            ))}
          </nav>
          <div className="header-right">
            {DEMO_MODE && <span className="preview-pill header-preview">{t.demo.pill}</span>}
            <span className="header-note"><span className="status-dot" /> {t.headerNote}</span>
            <button
              type="button"
              className="lang-toggle"
              onClick={toggleLang}
              aria-label={t.switchAria}
            >
              <Languages size={15} aria-hidden="true" />
              <span>{t.switchLang}</span>
            </button>
          </div>
        </header>

        <main className="main-content" id="main-content">
          <Routes>
            <Route path="/" element={<ScanPage />} />
            <Route path="/report" element={<ReportPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="*" element={<ScanPage />} />
          </Routes>
        </main>

        <footer className="site-footer">
          <span>{t.footerBuilt}</span>
          <a href="https://github.com/lilyblossm3-cloud/Khati" target="_blank" rel="noreferrer">{t.footerRepo} <span aria-hidden="true">↗</span></a>
        </footer>

        <nav className="mobile-tabs" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `mobile-tab${isActive ? ' active' : ''}`}>
              <Icon size={21} aria-hidden="true" /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </LanguageContext.Provider>
  )
}
