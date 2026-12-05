import { useEffect, useMemo, useState } from 'react'
import { BarChart3, Clock, FileCheck2, RefreshCw, WifiOff } from 'lucide-react'
import { CircleMarker, MapContainer, Popup, TileLayer } from 'react-leaflet'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { getStats, DEMO_MODE } from '../api.js'
import { useLanguage } from '../i18n.js'
import { issueColor, issueLabel } from '../utils/issues.js'

const DHAKA_CENTER = [23.8103, 90.4125]

function areaRadius(count) {
  const safeCount = Number(count) || 1
  return Math.min(34, Math.max(8, 6 + Math.sqrt(safeCount) * 6))
}

export default function DashboardPage() {
  const { lang, t } = useLanguage()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function loadStats() {
    setLoading(true)
    setError('')
    try {
      const data = await getStats()
      setStats(data)
    } catch (err) {
      setError(err?.message || 'load_error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  const issueData = useMemo(() => {
    if (!stats?.by_issue_type) return []
    return Object.entries(stats.by_issue_type).map(([key, count]) => ({
      issue: issueLabel(key, lang),
      key,
      count,
      color: issueColor(key),
    }))
  }, [stats, lang])

  const weekData = useMemo(() => stats?.by_week || [], [stats])
  const topBatches = useMemo(() => stats?.top_batches || [], [stats])
  const topProducts = useMemo(() => stats?.top_products || [], [stats])
  const areaPoints = useMemo(() => stats?.by_area || [], [stats])

  const isEmpty = !loading && !error && stats && stats.total_reports === 0 && stats.pending_reports === 0

  return (
    <div className="page-wrap dashboard-page">
      <div className="page-title-row">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> {t.dashboard.eyebrow}</p>
          <h1>{t.dashboard.title}</h1>
          <p className="page-subtitle">{t.dashboard.subtitle}</p>
          {DEMO_MODE && <p className="demo-inline-note">{t.demo.statsNote}</p>}
        </div>
        <span className="title-icon"><BarChart3 size={22} /></span>
      </div>

      {loading && (
        <div className="dashboard-loading" aria-label="Loading dashboard">
          <div className="dashboard-kpi-grid">
            <div className="skeleton-card" />
            <div className="skeleton-card" />
          </div>
          <div className="dashboard-chart-grid">
            <div className="skeleton-chart" />
            <div className="skeleton-chart" />
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="dashboard-state-card" role="alert">
          <WifiOff size={28} />
          <h2>{t.dashboard.unavailable}</h2>
          <p>{error === 'load_error' ? t.dashboard.loadError : error}</p>
          <button type="button" className="button button-secondary" onClick={loadStats}>
            <RefreshCw size={16} /> {t.common.tryAgain}
          </button>
        </div>
      )}

      {!loading && !error && isEmpty && (
        <div className="dashboard-state-card">
          <BarChart3 size={28} />
          <h2>{t.dashboard.emptyTitle}</h2>
          <p>{t.dashboard.emptyBody}</p>
        </div>
      )}

      {!loading && !error && stats && !isEmpty && (
        <div className="dashboard-sections">
          <section className="dashboard-kpi-grid" aria-label="Report counts">
            <div className="kpi-card">
              <div className="kpi-icon kpi-icon-approved"><FileCheck2 size={20} /></div>
              <div>
                <span className="kpi-label">{t.dashboard.approvedReports}</span>
                <strong className="kpi-value">{stats.total_reports ?? 0}</strong>
              </div>
            </div>
            <div className="kpi-card">
              <div className="kpi-icon kpi-icon-pending"><Clock size={20} /></div>
              <div>
                <span className="kpi-label">{t.dashboard.pendingReview}</span>
                <strong className="kpi-value">{stats.pending_reports ?? 0}</strong>
              </div>
            </div>
          </section>

          <section className="dashboard-chart-grid">
            <article className="dash-card">
              <div className="dash-card-header">
                <h2>{t.dashboard.byIssueTitle}</h2>
                <span>{t.dashboard.byIssueSub}</span>
              </div>
              {issueData.length === 0 ? (
                <p className="dash-empty">{t.dashboard.noIssueData}</p>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={issueData} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
                      <XAxis dataKey="issue" tick={{ fontSize: 11, fill: '#7a6a58' }} interval={0} angle={-12} textAnchor="end" height={54} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7a6a58' }} />
                      <Tooltip />
                      <Bar dataKey="count" name={t.dashboard.reportsReceivedLabel} radius={[4, 4, 0, 0]}>
                        {issueData.map((entry) => (
                          <Cell key={entry.key} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>

            <article className="dash-card">
              <div className="dash-card-header">
                <h2>{t.dashboard.byWeekTitle}</h2>
                <span>{t.dashboard.byWeekSub}</span>
              </div>
              {weekData.length === 0 ? (
                <p className="dash-empty">{t.dashboard.noWeekData}</p>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={260}>
                    <LineChart data={weekData} margin={{ top: 10, right: 14, left: -12, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#eadfce" />
                      <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#7a6a58' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#7a6a58' }} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="count"
                        name={t.dashboard.reportsReceivedLabel}
                        stroke="#b2742c"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#b2742c' }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </article>
          </section>

          <section className="dashboard-table-grid">
            <article className="dash-card">
              <div className="dash-card-header">
                <h2>{t.dashboard.topBatchesTitle}</h2>
                <span>{t.dashboard.topBatchesSub}</span>
              </div>
              {topBatches.length === 0 ? (
                <p className="dash-empty">{t.dashboard.noBatchData}</p>
              ) : (
                <div className="table-scroll">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>{t.dashboard.colBatch}</th>
                        <th>{t.dashboard.colProduct}</th>
                        <th>{t.dashboard.colReports}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topBatches.map((item) => (
                        <tr key={`${item.batch_no}-${item.product_name}`}>
                          <td><code>{item.batch_no}</code></td>
                          <td>{item.product_name}</td>
                          <td><strong>{item.count}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            <article className="dash-card">
              <div className="dash-card-header">
                <h2>{t.dashboard.topProductsTitle}</h2>
                <span>{t.dashboard.topProductsSub}</span>
              </div>
              {topProducts.length === 0 ? (
                <p className="dash-empty">{t.dashboard.noProductData}</p>
              ) : (
                <div className="table-scroll">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>{t.dashboard.colProduct}</th>
                        <th>{t.dashboard.colReports}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topProducts.map((item) => (
                        <tr key={item.product_name}>
                          <td>{item.product_name}</td>
                          <td><strong>{item.count}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          </section>

          <section className="dash-card">
            <div className="dash-card-header">
              <h2>{t.dashboard.byAreaTitle}</h2>
              <span>{t.dashboard.byAreaSub}</span>
            </div>
            {areaPoints.length === 0 ? (
              <p className="dash-empty">{t.dashboard.noAreaData}</p>
            ) : (
              <div className="dashboard-map-wrap">
                <MapContainer center={DHAKA_CENTER} zoom={7} scrollWheelZoom className="leaflet-map" style={{ height: '380px' }}>
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  {areaPoints.map((area, index) => (
                    <CircleMarker
                      key={`${area.lat}-${area.lng}-${index}`}
                      center={[area.lat, area.lng]}
                      radius={areaRadius(area.count)}
                      pathOptions={{ color: '#b2742c', weight: 2, fillColor: '#b2742c', fillOpacity: 0.35 }}
                    >
                      <Popup>
                        <div className="map-popup">
                          <strong>{t.dashboard.reportsReceivedLabel}: {area.count}</strong>
                          <span>{t.dashboard.areaLabel}: {Number(area.lat).toFixed(2)}, {Number(area.lng).toFixed(2)}</span>
                        </div>
                      </Popup>
                    </CircleMarker>
                  ))}
                </MapContainer>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

