import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, ChevronRight, LoaderCircle, LocateFixed, MapPin, ShieldCheck } from 'lucide-react'
import MapView from '../components/MapView.jsx'
import { ApiError, createReport, DEMO_MODE } from '../api.js'
import { useLanguage } from '../i18n.js'
import { ISSUE_TYPES, issueLabel } from '../utils/issues.js'

const DEFAULT_POINT = { lat: 23.8103, lng: 90.4125 }

function locationErrorMessage(error, t) {
  if (error.code === 1) return t.report.errors.geoDenied
  if (error.code === 2) return t.report.errors.geoUnavailable
  if (error.code === 3) return t.report.errors.geoTimeout
  return t.report.errors.geoOther
}

export default function ReportPage() {
  const { lang, t } = useLanguage()
  const location = useLocation()
  const navigate = useNavigate()
  const prefill = location.state || {}
  const [form, setForm] = useState({ product_name: prefill.product_name || '', batch_no: prefill.batch_no || '', issue_type: '', note: '', website: '' })
  const [point, setPoint] = useState(DEFAULT_POINT)
  const [errors, setErrors] = useState({})
  const [locationMessage, setLocationMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (location.state) navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, location.state, navigate])

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }))
    setErrors((current) => ({ ...current, [key]: '' }))
  }

  function useCurrentLocation() {
    setLocationMessage('')
    if (!navigator.geolocation) {
      setLocationMessage(t.report.errors.geoUnsupported)
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPoint({ lat: coords.latitude, lng: coords.longitude }); setLocationMessage(t.report.locationAdded) },
      (error) => setLocationMessage(locationErrorMessage(error, t)),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    )
  }

  async function submitReport(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.product_name.trim()) nextErrors.product_name = t.report.errors.enterProduct
    else if (form.product_name.trim().length > 120) nextErrors.product_name = t.report.errors.max120
    if (!form.issue_type) nextErrors.issue_type = t.report.errors.chooseIssue
    if (form.batch_no.length > 50) nextErrors.batch_no = t.report.errors.max50
    if (form.note.length > 500) nextErrors.note = t.report.errors.max500
    if (!Number.isFinite(point.lat) || point.lat < -90 || point.lat > 90) nextErrors.location = t.report.errors.validLocation
    if (!Number.isFinite(point.lng) || point.lng < -180 || point.lng > 180) nextErrors.location = t.report.errors.validLocation
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSubmitting(true)
    try {
      await createReport({
        product_name: form.product_name.trim(),
        batch_no: form.batch_no.trim() || null,
        issue_type: form.issue_type,
        lat: point.lat,
        lng: point.lng,
        note: form.note.trim() || null,
        website: form.website,
      })
      setSuccess(true)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ form: t.report.errors.duplicate })
      } else if (error instanceof ApiError && error.status === 429) {
        setErrors({ form: t.report.errors.rateLimit })
      } else if (error instanceof ApiError && error.status === 422) {
        const detail = error.details?.detail
        if (Array.isArray(detail) && detail.length > 0) {
          const fieldErrors = {}
          const unmapped = []
          for (const item of detail) {
            const key = item.loc?.at(-1)
            const message = item.msg || t.report.errors.fallback422
            if (key === 'lat' || key === 'lng') {
              fieldErrors.location = fieldErrors.location ? `${fieldErrors.location} ${message}` : message
            } else if (key === 'product_name' || key === 'batch_no' || key === 'issue_type' || key === 'note') {
              fieldErrors[key] = fieldErrors[key] ? `${fieldErrors[key]} ${message}` : message
            } else {
              unmapped.push(message)
            }
          }
          if (unmapped.length > 0) {
            fieldErrors.form = unmapped.join(' ')
          } else if (Object.keys(fieldErrors).length === 0) {
            fieldErrors.form = t.report.errors.fallback422
          }
          setErrors(fieldErrors)
        } else {
          setErrors({ form: String(detail || t.report.errors.fallback422) })
        }
      } else {
        setErrors({ form: error instanceof ApiError && error.status === 0 ? t.scan.errors.network : t.report.errors.generic })
      }
    } finally {
      setSubmitting(false)
    }
  }

  function reportAnother() {
    setForm({ product_name: '', batch_no: '', issue_type: '', note: '', website: '' })
    setPoint(DEFAULT_POINT)
    setErrors({})
    setSuccess(false)
  }

  if (success) return (
    <div className="page-wrap narrow-page">
      <section className="success-panel">
        <span className="success-icon"><CheckCircle2 size={35} /></span>
        <p className="eyebrow">{t.report.successEyebrow}</p>
        <h1>{t.report.successTitle}</h1>
        <p>{t.report.successBody}</p>
        {DEMO_MODE && <p className="demo-inline-note center-note">{t.demo.reportSuccessNote}</p>}
        <div className="success-actions">
          <Link className="button button-primary" to="/map">{t.report.viewMap} <ChevronRight size={17} /></Link>
          <button className="button button-secondary" onClick={reportAnother}>{t.report.reportAnother}</button>
        </div>
      </section>
    </div>
  )

  return (
    <div className="page-wrap report-page">
      <div className="page-title-row"><div><p className="eyebrow"><span className="eyebrow-line" /> {t.report.eyebrow}</p><h1>{t.report.title}</h1><p className="page-subtitle">{t.report.subtitle}</p></div><span className="title-icon"><MapPin size={22} /></span></div>
      <div className="report-layout">
        <form className="report-form" onSubmit={submitReport} noValidate>
          {DEMO_MODE && <p className="demo-inline-note">{t.demo.reportNote}</p>}
          <section className="form-section">
            <div className="form-section-heading"><span className="step-number">01</span><div><h2>{t.report.step1Title}</h2><p>{t.report.step1Subtitle}</p></div></div>
            <label className="field-label" htmlFor="product-name">{t.report.productName} <span className="required-mark">{t.report.required}</span></label>
            <input id="product-name" value={form.product_name} onChange={(event) => updateField('product_name', event.target.value)} maxLength="120" placeholder={t.report.productPlaceholder} aria-invalid={Boolean(errors.product_name)} aria-describedby={errors.product_name ? 'product-name-error' : undefined} />
            {errors.product_name && <span className="field-error" id="product-name-error">{errors.product_name}</span>}
            <label className="field-label" htmlFor="batch-number">{t.report.batchNumber} <span className="optional-mark">{t.report.optional}</span></label>
            <input id="batch-number" value={form.batch_no} onChange={(event) => updateField('batch_no', event.target.value)} maxLength="50" placeholder={t.report.batchPlaceholder} aria-invalid={Boolean(errors.batch_no)} />
            {errors.batch_no && <span className="field-error">{errors.batch_no}</span>}
            <label className="field-label" htmlFor="issue-type">{t.report.concern} <span className="required-mark">{t.report.required}</span></label>
            <select id="issue-type" value={form.issue_type} onChange={(event) => updateField('issue_type', event.target.value)} aria-invalid={Boolean(errors.issue_type)}>
              <option value="">{t.report.chooseIssue}</option>
              {ISSUE_TYPES.map((issue) => <option value={issue.value} key={issue.value}>{issueLabel(issue.value, lang)}</option>)}
            </select>
            {errors.issue_type && <span className="field-error">{errors.issue_type}</span>}
            <label className="field-label" htmlFor="report-note">{t.report.additionalNote} <span className="optional-mark">{t.report.optional}</span></label>
            <textarea id="report-note" value={form.note} onChange={(event) => updateField('note', event.target.value)} maxLength="500" rows="4" placeholder={t.report.notePlaceholder} aria-describedby="note-count" aria-invalid={Boolean(errors.note)} />
            {errors.note && <span className="field-error">{errors.note}</span>}
            <span className={`char-count${form.note.length > 480 ? ' near-limit' : ''}`} id="note-count">{form.note.length} / 500</span>
            <input
              type="text"
              name="website"
              value={form.website}
              onChange={(event) => updateField('website', event.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="visually-hidden"
              aria-hidden="true"
            />
          </section>
          <section className="form-section location-section">
            <div className="form-section-heading"><span className="step-number">02</span><div><h2>{t.report.step2Title}</h2><p>{t.report.step2Subtitle}</p></div></div>
            <button type="button" className="button button-secondary location-button" onClick={useCurrentLocation}><LocateFixed size={17} /> {t.report.useLocation}</button>
            {locationMessage && <p className="location-message" role="status">{locationMessage}</p>}
            <div className="location-map-wrap"><MapView height="250px" selectedPoint={point} onClick={(latlng) => { setPoint({ lat: latlng.lat, lng: latlng.lng }); setErrors((current) => ({ ...current, location: '' })); setLocationMessage(t.report.pinUpdated) }} /></div>
            <div className="coordinates"><MapPin size={15} /><span>{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</span><span className="map-tap-hint">{t.report.tapMap}</span></div>
            {errors.location && <span className="field-error">{errors.location}</span>}
          </section>
          <div className="report-submit-area">
            <div className="public-note"><ShieldCheck size={17} /><span>{t.report.publicNote}</span></div>
            {errors.form && <div className="inline-alert error-alert" role="alert"><AlertCircle size={17} />{errors.form}</div>}
            <button className="button button-primary submit-report" type="submit" disabled={submitting}>{submitting ? <><LoaderCircle className="spin" size={18} /> {t.report.sending}</> : <>{t.report.submit} <ChevronRight size={18} /></>}</button>
          </div>
        </form>
        <aside className="report-aside"><div className="aside-number">03</div><div className="aside-line" /><p>{t.report.asideTitleLine1}<br />{t.report.asideTitleLine2}</p><span>{t.report.asideBody}</span><Link to="/map" className="text-link">{t.report.exploreMap} <ChevronRight size={15} /></Link></aside>
      </div>
    </div>
  )
}
