import { useEffect, useState } from 'react'
import { CircleMarker, MapContainer, Popup, TileLayer, ZoomControl, useMap, useMapEvents } from 'react-leaflet'
import { useLanguage } from '../i18n.js'
import { formatReportDate } from '../utils/dates.js'
import { issueColor, issueLabel } from '../utils/issues.js'

export function MapBase() {
  const { t } = useLanguage()
  const [tilesFailed, setTilesFailed] = useState(false)
  return <>
    <ZoomControl key={t.common.zoomIn} zoomInTitle={t.common.zoomIn} zoomOutTitle={t.common.zoomOut} />
    {!tilesFailed && <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      eventHandlers={{ tileerror: () => setTilesFailed(true) }}
    />}
    {tilesFailed && <p className="tile-notice" role="status">{t.common.tilesFailed}</p>}
  </>
}

function MapController({ target, onClick }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.setView([target.lat, target.lng], Math.max(map.getZoom(), 10), { animate: false })
  }, [map, target])
  useMapEvents({ click: (event) => onClick?.(event.latlng) })
  return null
}

export default function MapView({ reports = [], height = '420px', target, onPinSelect, onClick, selectedPoint }) {
  const { lang, t } = useLanguage()
  return (
    <MapContainer center={[23.8103, 90.4125]} zoom={7} zoomControl={false} scrollWheelZoom={false} className="leaflet-map" style={{ height }}>
      <MapBase />
      <MapController target={target} onClick={onClick} />
      {reports.map((report) => (
        <CircleMarker
          key={report.id}
          center={[report.lat, report.lng]}
          radius={8}
          pathOptions={{ color: '#fff', weight: 2, fillColor: issueColor(report.issue_type), fillOpacity: 0.95 }}
          eventHandlers={{ click: () => onPinSelect?.(report) }}
        >
          <Popup>
            <div className="map-popup">
              <strong>{report.product_name}</strong>
              <span>{issueLabel(report.issue_type, lang)}</span>
              <span>{t.map.batchPrefix}: {report.batch_no || t.map.notProvided}</span>
              {report.note && <span>{report.note}</span>}
              <span>{formatReportDate(report.created_at, lang)}</span>
              {report.is_demo && <em>{t.common.demoData}</em>}
            </div>
          </Popup>
        </CircleMarker>
      ))}
      {selectedPoint && (
        <CircleMarker center={[selectedPoint.lat, selectedPoint.lng]} radius={9} pathOptions={{ color: '#fff', weight: 3, fillColor: '#b2742c', fillOpacity: 1 }} />
      )}
    </MapContainer>
  )
}
