import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ChevronRight, MapPin, Search, WifiOff } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import MapView from '../components/MapView.jsx'
import { getReports } from '../api.js'
import { useLanguage } from '../i18n.js'
import { formatReportDate } from '../utils/dates.js'
import { ISSUE_TYPES, issueColor, issueLabel } from '../utils/issues.js'

export default function MapPage() {
  const { lang, t } = useLanguage()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeIssue, setActiveIssue] = useState('all')
  const [params] = useSearchParams()
  const [search, setSearch] = useState(() => params.get('batch') || '')
  const [selected, setSelected] = useState(null)

  async function loadReports() {
    setLoading(true)
    setError('')
    try {
      setReports(await getReports())
    } catch {
      setError('load_error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadReports() }, [])

  const filteredReports = useMemo(() => reports.filter((report) => {
    const matchesIssue = activeIssue === 'all' || report.issue_type === activeIssue
    const query = search.trim().toLowerCase()
    const matchesSearch = !query || `${report.product_name || ''} ${report.batch_no || ''}`.toLowerCase().includes(query)
    return matchesIssue && matchesSearch
  }), [reports, activeIssue, search])

  return (
    <div className="map-page">
      <div className="page-wrap map-heading-wrap">
        <div className="page-title-row"><div><p className="eyebrow"><span className="eyebrow-line" /> {t.map.eyebrow}</p><h1>{t.map.title}</h1><p className="page-subtitle">{t.map.subtitle}</p></div><div className="report-count"><strong>{reports.length}</strong><span>{t.map.reportsLabel1}<br />{t.map.reportsLabel2}</span></div></div>
      </div>
      <section className="map-banner"><div><AlertTriangle size={18} /><span>{t.map.bannerText}</span></div><span className="demo-key"><i /> {t.map.demoReportKey}</span></section>
      <section className="map-main-area">
        <div className="map-toolbar page-wrap">
          <div className="filter-chips" role="group" aria-label={t.map.allReports}>
            <button type="button" className={`filter-chip${activeIssue === 'all' ? ' selected' : ''}`} aria-pressed={activeIssue === 'all'} onClick={() => setActiveIssue('all')}>{t.map.allReports}</button>
            {ISSUE_TYPES.map((issue) => <button key={issue.value} type="button" className={`filter-chip${activeIssue === issue.value ? ' selected' : ''}`} aria-pressed={activeIssue === issue.value} onClick={() => setActiveIssue(issue.value)}><i style={{ backgroundColor: issue.color }} />{issueLabel(issue.value, lang)}</button>)}
          </div>
          <label className="map-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t.map.searchPlaceholder} aria-label={t.map.searchPlaceholder} />{search && <button type="button" aria-label={t.map.clearSearch} onClick={() => setSearch('')}>×</button>}</label>
        </div>
        <div className="map-frame page-wrap">
          {loading ? <div className="map-loading" aria-label={t.common.loading}><div className="skeleton-map" /><div className="skeleton-row" /><div className="skeleton-row short" /></div> : error ? <div className="map-error"><WifiOff size={27} /><h2>{t.map.unavailable}</h2><p>{t.map.loadError}</p><button className="button button-secondary" onClick={loadReports}>{t.common.tryAgain}</button></div> : (
            <MapView reports={filteredReports} height="440px" target={filteredReports.includes(selected) ? selected : null} onPinSelect={setSelected} />
          )}
        </div>
      </section>
      <section className="reports-list-section page-wrap">
        <div className="list-heading"><div><p className="eyebrow">{t.map.latestEyebrow}</p><h2>{t.map.recentReports} <span>{filteredReports.length}</span></h2></div><span className="sort-label">{t.map.newestFirst}</span></div>
        {loading ? <div className="report-skeleton-list" aria-label={t.common.loading}><div /><div /><div /></div> : error ? null : filteredReports.length === 0 ? (
          <div className="empty-reports"><span><MapPin size={23} /></span><h3>{t.map.noMatching}</h3><p>{t.map.tryDifferent}</p></div>
        ) : (
          <div className="report-list">
            {filteredReports.map((report) => <button className={`report-list-item${selected?.id === report.id ? ' selected' : ''}`} aria-pressed={selected?.id === report.id} key={report.id} onClick={() => setSelected(report)}>
              <span className="report-pin-dot" style={{ backgroundColor: issueColor(report.issue_type) }} />
              <span className="report-list-main"><strong>{report.product_name}</strong><span>{issueLabel(report.issue_type, lang)} <i /> {report.batch_no ? `${t.map.batchPrefix} ${report.batch_no}` : t.map.noBatchListed}</span></span>
              <span className="report-list-date">{formatReportDate(report.created_at, lang)}{report.is_demo && <em>{t.common.demo}</em>}</span>
              {selected?.id === report.id && <span className="selected-location">{report.lat.toFixed(3)}, {report.lng.toFixed(3)}</span>}
              <ChevronRight className="list-chevron" size={17} />
            </button>)}
          </div>
        )}
      </section>
    </div>
  )
}
