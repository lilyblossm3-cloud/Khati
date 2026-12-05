import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, CheckCircle2, ChevronRight, LoaderCircle, LocateFixed, MapPin, ShieldCheck } from 'lucide-react'
import MapView from '../components/MapView.jsx'
import { ApiError, createReport, hasPendingReport, DEMO_MODE } from '../api.js'
import { useLanguage } from '../i18n.js'
import { ISSUE_TYPES, issueLabel } from '../utils/issues.js'

const DEFAULT_POINT = { lat: 23.8103, lng: 90.4125 }

function locationErrorMessage(error) {
  if (error.code === 1) return 'geoDenied'
  if (error.code === 2) return 'geoUnavailable'
  if (error.code === 3) return 'geoTimeout'
  return 'geoOther'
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
  const receiptId = new URLSearchParams(location.search).get('saved')
  const success = hasPendingReport(receiptId)
  const successHeading = useRef(null)

  useEffect(() => { if (success) successHeading.current?.focus() }, [success])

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
      setLocationMessage('geoUnsupported')
      return
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setPoint({ lat: coords.latitude, lng: coords.longitude }); setLocationMessage('locationAdded') },
      (error) => setLocationMessage(locationErrorMessage(error)),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    )
  }

  async function submitReport(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!form.product_name.trim()) nextErrors.product_name = 'enterProduct'
    else if (form.product_name.trim().length > 120) nextErrors.product_name = 'max120'
    if (!form.issue_type) nextErrors.issue_type = 'chooseIssue'
    if (form.batch_no.length > 50) nextErrors.batch_no = 'max50'
    if (form.note.length > 500) nextErrors.note = 'max500'
    if (!Number.isFinite(point.lat) || point.lat < -90 || point.lat > 90) nextErrors.location = 'validLocation'
    if (!Number.isFinite(point.lng) || point.lng < -180 || point.lng > 180) nextErrors.location = 'validLocation'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      event.currentTarget.elements[Object.keys(nextErrors)[0]]?.focus()
      return
    }

    setSubmitting(true)
    try {
      const saved = await createReport({
        product_name: form.product_name.trim(),
        batch_no: form.batch_no.trim() || null,
        issue_type: form.issue_type,
        lat: point.lat,
        lng: point.lng,
        note: form.note.trim() || null,
        website: form.website,
      })
      navigate(`/report?saved=${saved.id}`, { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrors({ form: 'duplicate' })
      } else {
        setErrors({ form: 'generic' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  function reportAnother() {
    setForm({ product_name: '', batch_no: '', issue_type: '', note: '', website: '' })
    setPoint(DEFAULT_POINT)
    setErrors({})
    setLocationMessage('')
    navigate('/report', { replace: true, state: null })
  }

  if (success) return (
    <div className="page-wrap narrow-page">
      <section className="success-panel">
        <span className="success-icon"><CheckCircle2 size={35} /></span>
        <p className="eyebrow">{t.report.successEyebrow}</p>
        <h1 ref={successHeading} tabIndex={-1}>{t.report.successTitle}</h1>
        <p>{t.report.successBody}</p>
        {DEMO_MODE && <p className="demo-inline-note center-note">{t.demo.reportSuccessNote}</p>}
        <div className="success-actions">
          <Link className="button button-primary" to="/dashboard">{t.nav.dashboard} <ChevronRight size={17} /></Link>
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
            <input required name="product_name" id="product-name" value={form.product_name} onChange={(event) => updateField('product_name', event.target.value)} maxLength="120" placeholder={t.report.productPlaceholder} aria-invalid={Boolean(errors.product_name)} aria-describedby={errors.product_name ? 'product-name-error' : undefined} />
            {errors.product_name && <span className="field-error" id="product-name-error">{t.report.errors[errors.product_name] || errors.product_name}</span>}
            <label className="field-label" htmlFor="batch-number">{t.report.batchNumber} <span className="optional-mark">{t.report.optional}</span></label>
            <input id="batch-number" value={form.batch_no} onChange={(event) => updateField('batch_no', event.target.value)} maxLength="50" placeholder={t.report.batchPlaceholder} aria-invalid={Boolean(errors.batch_no)} />
            {errors.batch_no && <span className="field-error">{t.report.errors[errors.batch_no] || errors.batch_no}</span>}
            <label className="field-label" htmlFor="issue-type">{t.report.concern} <span className="required-mark">{t.report.required}</span></label>
            <select required name="issue_type" aria-describedby={errors.issue_type ? 'issue-error' : undefined} id="issue-type" value={form.issue_type} onChange={(event) => updateField('issue_type', event.target.value)} aria-invalid={Boolean(errors.issue_type)}>
              <option value="">{t.report.chooseIssue}</option>
              {ISSUE_TYPES.map((issue) => <option value={issue.value} key={issue.value}>{issueLabel(issue.value, lang)}</option>)}
            </select>
            {errors.issue_type && <span className="field-error" id="issue-error">{t.report.errors[errors.issue_type]}</span>}
            <label className="field-label" htmlFor="report-note">{t.report.additionalNote} <span className="optional-mark">{t.report.optional}</span></label>
            <textarea id="report-note" value={form.note} onChange={(event) => updateField('note', event.target.value)} maxLength="500" rows="4" placeholder={t.report.notePlaceholder} aria-describedby="note-count" aria-invalid={Boolean(errors.note)} />
            {errors.note && <span className="field-error">{t.report.errors[errors.note] || errors.note}</span>}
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
            <label className="field-label" htmlFor="sample-location">{t.report.sampleLocation}</label>
            <select id="sample-location" value={point.lat === DEFAULT_POINT.lat && point.lng === DEFAULT_POINT.lng ? 'dhaka' : point.lat === 24.3636 && point.lng === 88.6241 ? 'rajshahi' : 'custom'} onChange={(event) => {
              setPoint(event.target.value === 'dhaka' ? DEFAULT_POINT : { lat: 24.3636, lng: 88.6241 })
              setLocationMessage('')
            }}>
              <option value="dhaka">{lang === 'bn' ? 'ঢাকা' : 'Dhaka'}</option>
              <option value="rajshahi">{lang === 'bn' ? 'রাজশাহী' : 'Rajshahi'}</option>
              <option hidden value="custom">{t.report.pinUpdated}</option>
            </select>
            <button type="button" className="button button-secondary location-button" onClick={useCurrentLocation}><LocateFixed size={17} /> {t.report.useLocation}</button>
            {locationMessage && <p className="location-message" role="status">{t.report[locationMessage] || t.report.errors[locationMessage]}</p>}
            <div className="location-map-wrap"><MapView height="250px" target={point} selectedPoint={point} onClick={(latlng) => { setPoint({ lat: latlng.lat, lng: latlng.lng }); setErrors((current) => ({ ...current, location: '' })); setLocationMessage('pinUpdated') }} /></div>
            <div className="coordinates"><MapPin size={15} /><span>{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</span><span className="map-tap-hint">{t.report.tapMap}</span></div>
            {errors.location && <span className="field-error">{t.report.errors[errors.location] || errors.location}</span>}
          </section>
          <div className="report-submit-area">
            <div className="public-note"><ShieldCheck size={17} /><span>{t.report.publicNote}</span></div>
            {errors.form && <div className="inline-alert error-alert" role="alert"><AlertCircle size={17} />{t.report.errors[errors.form] || errors.form}</div>}
            <button className="button button-primary submit-report" type="submit" disabled={submitting}>{submitting ? <><LoaderCircle className="spin" size={18} /> {t.report.sending}</> : <>{t.report.submit} <ChevronRight size={18} /></>}</button>
          </div>
        </form>
        <aside className="report-aside"><p>{t.report.asideTitleLine1}<br />{t.report.asideTitleLine2}</p><span>{t.report.asideBody}</span><Link to="/map" className="text-link">{t.report.exploreMap} <ChevronRight size={15} /></Link></aside>
      </div>
    </div>
  )
}
