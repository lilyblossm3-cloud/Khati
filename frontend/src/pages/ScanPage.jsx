import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, Check, CheckCircle2, ChevronRight, CircleHelp, Clock3, FileText, FlaskConical, ImagePlus, LoaderCircle, RotateCcw, ShieldAlert, ShieldCheck, Sparkles, Square, Trash2, Upload, Volume2 } from 'lucide-react'
import { analyzeImages, ApiError, DEMO_MODE, evaluateExtracted, getBatchRisk } from '../api.js'
import { DEMO_SCENARIO_KEYS, parseDate } from '../mockData.js'
import ComplaintPanel from '../components/ComplaintPanel.jsx'
import { translateAllergen, translateCategory, translateFieldLabel, translateReason, useLanguage } from '../i18n.js'
import { formatDate } from '../utils/dates.js'
import { resizeImage } from '../utils/images.js'
import { issueLabel } from '../utils/issues.js'

const VERDICT_META = {
  LOOKS_OK: { icon: CheckCircle2, className: 'verdict-ok' },
  SUSPICIOUS: { icon: ShieldAlert, className: 'verdict-suspicious' },
  EXPIRED: { icon: Clock3, className: 'verdict-expired' },
  UNREADABLE: { icon: CircleHelp, className: 'verdict-unreadable' },
}

const DEMO_SCENARIO_VERDICT = {
  looks_ok: 'LOOKS_OK',
  suspicious: 'SUSPICIOUS',
  expired: 'EXPIRED',
  unreadable: 'UNREADABLE',
}

function apiErrorMessage(error, t) {
  const err = t.scan.errors
  if (error?.name === 'AbortError') return err.unreadablePhotos
  if (!(error instanceof ApiError)) return err.generic
  if (error.status === 0) return err.network
  if (error.status === 429) return err.rateLimit
  if (error.status === 400) return error.message || err.badRequestFallback
  if (error.status === 502 || error.status === 504) return err.unreadablePhotos
  return error.message || err.generic
}

function PhotoSlot({ slot, index, image, onChoose, onRemove, disabled, addPhotoLabel, removePhotoLabel }) {
  const inputRef = useRef(null)
  return (
    <div className={`photo-slot${image ? ' has-image' : ''}`}>
      {image ? (
        <>
          <img className="photo-thumb" src={image.preview} alt={slot.title} />
          <div className="photo-slot-info"><strong>{slot.title}</strong><span>{slot.hint}</span></div>
          <button type="button" className="icon-button remove-photo" onClick={() => onRemove(image.id)} aria-label={`${removePhotoLabel}: ${slot.title}`} disabled={disabled}><Trash2 size={17} /></button>
        </>
      ) : (
        <>
          <span className="photo-add" aria-hidden="true">
            <ImagePlus size={22} />
          </span>
          <div className="photo-slot-info"><strong>{slot.title}</strong><span>{slot.hint}</span></div>
          <button aria-label={`${addPhotoLabel}: ${slot.title}`} className="photo-select" type="button" onClick={() => inputRef.current?.click()} disabled={disabled}>{addPhotoLabel}</button>
          <input ref={inputRef} hidden type="file" accept="image/*" onChange={(event) => { onChoose(event.target.files?.[0], index); event.target.value = '' }} aria-label={slot.title} />
        </>
      )}
    </div>
  )
}

export default function ScanPage() {
  const { lang, t } = useLanguage()
  const [images, setImages] = useState([])
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [slow, setSlow] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [editMode, setEditMode] = useState(false)
  const [edited, setEdited] = useState({})
  const [invalidField, setInvalidField] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [updated, setUpdated] = useState(false)
  const [confirmed, setConfirmed] = useState(false)
  const [showComplaint, setShowComplaint] = useState(false)
  const [voices, setVoices] = useState([])
  const [speaking, setSpeaking] = useState(false)
  const imageUrls = useRef(new Set())
  const pendingUploads = useRef(0)
  const photoCount = useRef(0)
  const totalImageBytes = useRef(0)
  const resultRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => () => imageUrls.current.forEach((url) => URL.revokeObjectURL(url)), [])

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const synth = window.speechSynthesis
    const loadVoices = () => setVoices(synth.getVoices() || [])
    loadVoices()
    synth.addEventListener?.('voiceschanged', loadVoices)
    return () => {
      synth.removeEventListener?.('voiceschanged', loadVoices)
      synth.cancel()
    }
  }, [])

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setSpeaking(false)
  }, [lang])

  useLayoutEffect(() => {
    if (result) resultRef.current?.focus()
  }, [result])

  async function addImage(file, slotIndex) {
    if (!file) return
    setError('')
    if (photoCount.current + pendingUploads.current >= 5) {
      setError(t.scan.maxPhotosError)
      return
    }
    pendingUploads.current += 1
    try {
      const resized = await resizeImage(file)
      pendingUploads.current -= 1
      if (totalImageBytes.current + resized.size > 15 * 1024 * 1024) {
        setError(t.scan.maxBytesError)
        return
      }
      const preview = URL.createObjectURL(resized)
      imageUrls.current.add(preview)
      photoCount.current += 1
      totalImageBytes.current += resized.size
      setImages((current) => [...current, { id: `${Date.now()}-${Math.random()}`, file: resized, preview, slotIndex }])
    } catch (issue) {
      pendingUploads.current -= 1
      setError(t.scan.imageError)
    }
  }

  function removeImage(id) {
    const removed = images.find(image => image.id === id)
    if (!removed) return
    URL.revokeObjectURL(removed.preview)
    imageUrls.current.delete(removed.preview)
    photoCount.current -= 1
    totalImageBytes.current -= removed.file.size
    setImages(current => current.filter(image => image.id !== id))
  }

  async function runAnalysis(sampleKey = null) {
    if (busy || savingEdit) return
    if (!sampleKey && !images.length) return
    setInvalidField(null)
    setBusy(true)
    setError('')
    setResult(null)
    setSlow(false)
    setElapsed(0)
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 90000)
    const slowNotice = window.setTimeout(() => setSlow(true), 6000)
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000)
    try {
      const response = await analyzeImages(
        sampleKey ? [] : images.map((image) => image.file),
        controller.signal,
        sampleKey || undefined,
      )
      setResult(response)
      setEdited({
        batch_no: response.extracted.batch_no || '',
        mfg_date: response.extracted.mfg_date || '',
        exp_date: response.extracted.exp_date || '',
      })
      setConfirmed(false)
      setUpdated(false)
      setEditMode(false)
      setShowComplaint(false)
    } catch (issue) {
      setError(apiErrorMessage(issue, t))
    } finally {
      window.clearTimeout(timeout)
      window.clearTimeout(slowNotice)
      window.clearInterval(timer)
      setBusy(false)
    }
  }

  function checkProduct() {
    runAnalysis()
  }

  async function saveCorrections(event) {
    event.preventDefault()
    if (!result || savingEdit) return
    for (const key of ['mfg_date', 'exp_date']) {
      if (edited[key]?.trim() && !parseDate(edited[key], key === 'exp_date')) {
        setInvalidField(key)
        event.currentTarget.elements[key].focus()
        return
      }
    }
    setInvalidField(null)
    setSavingEdit(true)
    setError('')
    const extracted = { ...result.extracted, ...edited }
    for (const key of ['batch_no', 'mfg_date', 'exp_date']) extracted[key] = extracted[key]?.trim() || null
    try {
      const [evaluation, nextBatchRisk] = await Promise.all([
        evaluateExtracted(extracted),
        extracted.batch_no ? getBatchRisk(extracted.batch_no).catch(() => null) : Promise.resolve(null),
      ])
      setResult({
        ...result,
        extracted,
        verdict: evaluation.verdict,
        reasons: evaluation.reasons,
        verification: { status: 'skipped', fields_disagreeing: [] },
        batch_risk: nextBatchRisk,
      })
      setConfirmed(false)
      setUpdated(true)
      setEditMode(false)
    } catch (issue) {
      setError(issue instanceof ApiError && issue.status === 422 ? t.scan.errors.invalidDate : apiErrorMessage(issue, t))
    } finally {
      setSavingEdit(false)
    }
  }

  function startOver() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
    }
    setImages((current) => {
      current.forEach((image) => {
        URL.revokeObjectURL(image.preview)
        imageUrls.current.delete(image.preview)
      })
      photoCount.current = 0
      totalImageBytes.current = 0
      return []
    })
    setResult(null)
    setError('')
    setEditMode(false)
    setUpdated(false)
    setShowComplaint(false)
    document.querySelector('.demo-scenario')?.focus()
  }

  const verdictMeta = result ? VERDICT_META[result.verdict] || VERDICT_META.UNREADABLE : null
  const verdictTitle = result ? (t.scan.verdicts[result.verdict] || t.scan.verdicts.UNREADABLE) : ''
  const ResultIcon = verdictMeta?.icon
  const disagreeingFields = result?.verification?.status === 'disagree' ? (result.verification.fields_disagreeing || []) : []
  const disagreeingSet = new Set(disagreeingFields)
  const disagreeingLabelText = disagreeingFields.map((field) => translateFieldLabel(field, lang)).join(', ')
  const batchRisk = result?.batch_risk && result.batch_risk.level !== 'none' ? result.batch_risk : null
  const allergens = result?.ingredients?.allergens || []
  const cautionAdditives = result?.ingredients?.caution_additives || []

  const speechLang = lang === 'bn' ? 'bn-BD' : 'en-US'
  const speechPrefix = lang === 'bn' ? 'bn' : 'en'
  const matchingVoice = voices.find((v) => v.lang?.toLowerCase() === speechLang.toLowerCase())
    || voices.find((v) => v.lang?.toLowerCase().startsWith(speechPrefix))
  const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window && Boolean(matchingVoice)

  function toggleSpeak() {
    if (!speechSupported || !result) return
    const synth = window.speechSynthesis
    if (speaking) {
      synth.cancel()
      setSpeaking(false)
      return
    }
    synth.cancel()
    const translatedReasons = (result.reasons || []).map((item) => translateReason(item, lang))
    const textToRead = [t.demo.sampleResultNote, verdictTitle, t.scan.limitationsNote, ...translatedReasons].filter(Boolean).join('. ')
    const utterance = new SpeechSynthesisUtterance(textToRead)
    utterance.lang = speechLang
    utterance.voice = matchingVoice
    utterance.onend = () => setSpeaking(false)
    utterance.onerror = () => setSpeaking(false)
    setSpeaking(true)
    synth.speak(utterance)
  }

  const fields = result ? [
    [t.scan.detailLabels.product, result.extracted.product_name],
    [t.scan.detailLabels.category, translateCategory(result.extracted.category, lang)],
    [t.scan.detailLabels.batchNo, result.extracted.batch_no],
    [t.scan.detailLabels.mfgDate, result.extracted.mfg_date ? formatDate(result.extracted.mfg_date, lang) : null],
    [t.scan.detailLabels.expDate, result.extracted.exp_date ? formatDate(result.extracted.exp_date, lang) : null],
    [t.scan.detailLabels.bsti, result.extracted.bsti_mark_seen ? t.common.yes : result.extracted.bsti_mark_seen === false ? t.common.no : null],
  ] : []

  return (
    <div className="page-wrap scan-page">
      <section className="scan-hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-line" /> {t.scan.eyebrow}
            {DEMO_MODE && <span className="preview-pill"><Sparkles size={12} aria-hidden="true" /> {t.demo.pill}</span>}
          </p>
          <h1>{t.scan.heroTitleLine1}<br className="desktop-break" /> <em>{t.scan.heroTitleLine2}</em></h1>
          <p className="hero-subtitle">{t.scan.heroSubtitle}</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="art-ring ring-one" /><div className="art-ring ring-two" />
          <div className="art-label"><span className="art-small">{t.scan.artSmall}</span><ShieldCheck size={46} /><span>{t.scan.artLabelLine1}<br />{t.scan.artLabelLine2}</span></div>
          <span className="art-spark spark-one">✳</span><span className="art-spark spark-two">+</span>
        </div>
      </section>

      {DEMO_MODE && (
        <section className="demo-panel" aria-labelledby="demo-heading">
          <div className="demo-panel-head">
            <span className="demo-panel-icon"><FlaskConical size={19} aria-hidden="true" /></span>
            <div>
              <h2 id="demo-heading" tabIndex={-1}>{t.demo.sampleTitle}</h2>
              <p>{t.demo.sampleIntro}</p>
            </div>
          </div>
          <div className="demo-scenario-grid" role="group" aria-label={t.demo.sampleTitle}>
            {DEMO_SCENARIO_KEYS.map((key) => {
              const meta = VERDICT_META[DEMO_SCENARIO_VERDICT[key]]
              const Icon = meta.icon
              return (
                <button
                  key={key}
                  type="button"
                  className="demo-scenario"
                  onClick={() => runAnalysis(key)}
                  disabled={busy || savingEdit}
                >
                  <span className={`demo-scenario-icon ${meta.className}`}><Icon size={18} aria-hidden="true" /></span>
                  <span className="demo-scenario-text">
                    <strong>{t.demo.scenarios[key]}</strong>
                    <small>{t.demo.scenarioHints[key]}</small>
                  </span>
                </button>
              )
            })}
          </div>
          {busy && <p role="status">{t.scan.readingLabel}</p>}
        </section>
      )}

      {result && verdictMeta && (
        <section className="result-section" tabIndex={-1} aria-labelledby="result-title" ref={resultRef}>
          <div className="section-heading-row result-section-heading"><div><p className="eyebrow">{t.scan.step2Eyebrow} <span className="heading-separator">/</span> {t.scan.step2Label}</p><h2>{t.scan.step2Title}</h2></div><button className="text-button quiet-button" onClick={startOver}><RotateCcw size={15} /> {t.scan.startOver}</button></div>
          <article className="result-card">
            <div className={`verdict-banner ${verdictMeta.className}`}>
              <ResultIcon size={29} strokeWidth={2} />
              <div className="verdict-banner-text">
                <span className="verdict-kicker">{t.scan.verdictKicker}</span>
                <h3 id="result-title">{verdictTitle}</h3>
              </div>
              <div className="listen-area">
                {speechSupported ? (
                  <button type="button" className="listen-button" onClick={toggleSpeak}>
                    {speaking ? <Square size={15} /> : <Volume2 size={16} />}
                    <span>{speaking ? t.scan.stopListening : t.scan.listen}</span>
                  </button>
                ) : (
                  <span className="voice-unavailable">{t.scan.voiceUnavailable}</span>
                )}
              </div>
            </div>
            <div className="result-content">
              {DEMO_MODE && <div className="demo-result-note"><Sparkles size={15} aria-hidden="true" /><span>{t.demo.sampleResultNote}</span></div>}
              <p className="limitations-note"><ShieldCheck size={17} /><span>{t.scan.limitationsNote}</span></p>
              {updated && <div className="updated-note"><Check size={16} /> {t.scan.updatedNote}</div>}
              {result.verification?.status === 'disagree' && (
                <div className="verifier-warning" role="status">
                  <AlertTriangle size={17} />
                  <span>{t.scan.verifierPrefix} {disagreeingLabelText || t.scan.labelDetailsFallback}</span>
                </div>
              )}
              {result.extracted.confidence < 0.7 && <div className="confidence-warning"><AlertTriangle size={17} /><span>{t.scan.confidenceWarning}</span></div>}
              <div className="details-grid">{fields.map(([label, value]) => <div className="detail-cell" key={label}><span>{label}</span><strong>{value == null || value === '' ? t.common.notFound : value}</strong></div>)}</div>
              {result.reasons?.length > 0 && (
                <div className="reasons-block">
                  <h4>{t.scan.reasonsHeading}</h4>
                  <ul>{result.reasons.map((reason, index) => <li key={`${reason}-${index}`}>{translateReason(reason, lang)}</li>)}</ul>
                </div>
              )}
              <div className="confidence-row"><span>{t.scan.confidenceLabel}</span><div className="confidence-track" role="progressbar" aria-label={t.scan.confidenceLabel} aria-valuenow={Math.round(result.extracted.confidence * 100)} aria-valuemin="0" aria-valuemax="100"><span style={{ width: `${Math.max(0, Math.min(100, result.extracted.confidence * 100))}%` }} /></div><strong>{Math.round(result.extracted.confidence * 100)}%</strong></div>
              <div className="correction-block">
                <div className="correction-prompt"><div><strong>{t.scan.isThisCorrect}</strong><span>{t.scan.checkAgainstPackage}</span></div><div className="correction-actions"><button className={`button ${confirmed ? 'button-confirmed' : 'button-secondary'}`} aria-pressed={confirmed} onClick={() => setConfirmed(true)}><Check size={16} /> {confirmed ? t.scan.confirmed : t.scan.looksRight}</button><button className="text-button" aria-expanded={editMode} disabled={savingEdit} onClick={() => {
                  setEdited({ batch_no: result.extracted.batch_no || '', mfg_date: result.extracted.mfg_date || '', exp_date: result.extracted.exp_date || '' })
                  setInvalidField(null)
                  setEditMode(!editMode)
                }}>{editMode ? t.scan.cancelEdit : t.scan.editDetails}</button></div></div>
                {editMode && <form className="edit-form" onSubmit={saveCorrections}>
                  <label className={disagreeingSet.has('batch_no') ? 'field-disagree' : ''}>
                    {t.fields.batch_no}
                    <input value={edited.batch_no} onChange={(event) => setEdited({ ...edited, batch_no: event.target.value })} maxLength="50" />
                  </label>
                  <label className={disagreeingSet.has('mfg_date') ? 'field-disagree' : ''}>
                    {t.fields.mfg_date}
                    <input name="mfg_date" aria-invalid={invalidField === 'mfg_date'} aria-describedby={invalidField === 'mfg_date' ? 'edit-error' : undefined} type="text" placeholder={t.scan.datePlaceholder} value={edited.mfg_date || ''} onChange={(event) => setEdited({ ...edited, mfg_date: event.target.value })} />
                  </label>
                  <label className={disagreeingSet.has('exp_date') ? 'field-disagree' : ''}>
                    {t.fields.exp_date}
                    <input name="exp_date" aria-invalid={invalidField === 'exp_date'} aria-describedby={invalidField === 'exp_date' ? 'edit-error' : undefined} type="text" placeholder={t.scan.datePlaceholder} value={edited.exp_date || ''} onChange={(event) => setEdited({ ...edited, exp_date: event.target.value })} />
                  </label>
                  {invalidField && <span id="edit-error" className="field-error" role="alert">{t.scan.errors.invalidDate}</span>}
                  <button className="button button-primary" type="submit" disabled={savingEdit}>{savingEdit ? <LoaderCircle className="spin" size={17} /> : <Check size={17} />} {t.scan.saveCorrections}</button>
                </form>}
              </div>
              {batchRisk && (
                <div className={`batch-risk-box level-${batchRisk.level}`}>
                  <div className="batch-risk-head">
                    <span className={`batch-risk-badge level-${batchRisk.level}`}>
                      <AlertTriangle size={14} />
                      {t.scan.batchRiskPrefix} {batchRisk.last_30_days} {t.scan.batchRiskSuffix}
                    </span>
                    <span className={`batch-risk-level level-${batchRisk.level}`}>{t.riskLevels[batchRisk.level] || batchRisk.level}</span>
                  </div>
                  {batchRisk.issue_types && Object.keys(batchRisk.issue_types).length > 0 && (
                    <p className="batch-risk-issues">
                      {Object.entries(batchRisk.issue_types).map(([type, count]) => (
                        <span className="batch-issue" key={type}>{issueLabel(type, lang)} ({count})</span>
                      ))}
                    </p>
                  )}
                  <Link to={`/map?batch=${encodeURIComponent(result.extracted.batch_no)}`} className="text-link">{t.scan.seeReportsOnMap} <ChevronRight size={15} /></Link>
                </div>
              )}
              {(allergens.length > 0 || cautionAdditives.length > 0) && (
                <div className="ingredients-block">
                  {allergens.length > 0 && (
                    <div className="ingredient-section">
                      <h4>{t.scan.allergensHeading}</h4>
                      <div className="allergen-chips">
                        {allergens.map((item) => <span className="allergen-chip" key={item}>{translateAllergen(item, lang)}</span>)}
                      </div>
                    </div>
                  )}
                  {cautionAdditives.length > 0 && (
                    <div className="ingredient-section">
                      <h4>{t.scan.cautionAdditivesHeading}</h4>
                      <ul className="caution-list">
                        {cautionAdditives.map((item) => (
                          <li key={item.name}>
                            <strong>{lang === 'bn' && item.name === 'Tartrazine' ? 'টারট্রাজিন' : item.name}</strong>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="result-bottom-actions">
                <button type="button" className="button button-secondary" aria-expanded={showComplaint} onClick={() => setShowComplaint((open) => !open)}>
                  <FileText size={17} /> {showComplaint ? t.scan.hideComplaint : t.scan.prepareComplaint}
                </button>
                <button type="button" className="button button-secondary" onClick={() => navigate('/report', { state: { product_name: result.extracted.product_name || '', batch_no: result.extracted.batch_no || '' } })}>{t.scan.reportThisProduct} <ChevronRight size={17} /></button>
                <button type="button" className="button button-primary" onClick={startOver}>{t.scan.scanAnother}</button>
              </div>
              {showComplaint && <ComplaintPanel result={result} />}
            </div>
          </article>
        </section>
      )}

      <details className="scan-panel">
        <summary>{t.scan.step1Title}</summary>
        <span className="photo-count"><ImagePlus size={15} /> {images.length} / 5</span>
        <p className="section-intro">{t.scan.step1Intro}</p>
        <div className="photo-grid">
          {t.scan.slots.map((slot, index) => (
            <PhotoSlot
              key={index}
              slot={slot}
              index={index}
              image={images.find((image) => image.slotIndex === index)}
              onChoose={addImage}
              onRemove={removeImage}
              disabled={busy}
              addPhotoLabel={t.scan.addPhoto}
              removePhotoLabel={t.scan.removePhoto}
            />
          ))}
          {images.filter((image) => image.slotIndex >= 4).map((image) => (
            <div className="photo-slot has-image extra-slot" key={image.id}>
              <img className="photo-thumb" src={image.preview} alt={t.scan.additionalPhoto} />
              <div className="photo-slot-info"><strong>{t.scan.additionalPhoto}</strong><span>{t.scan.photoAdded}</span></div>
              <button type="button" className="icon-button remove-photo" onClick={() => removeImage(image.id)} aria-label={`${t.scan.removePhoto}: ${t.scan.additionalPhoto}`} disabled={busy}><Trash2 size={17} /></button>
            </div>
          ))}
          {images.length < 5 && (
            <label className="extra-photo-slot">
              <input className="visually-hidden" type="file" accept="image/*" onChange={(event) => { addImage(event.target.files?.[0], 4); event.target.value = '' }} disabled={busy} />
              <span className="extra-add-icon"><Upload size={19} /></span><span>{t.scan.addAnotherAngle}</span>
            </label>
          )}
        </div>
        <div className="scan-actions">
          <div className="privacy-hint"><ShieldCheck size={16} /><span>{t.scan.privacyHint}</span></div>
          <button className="button button-primary check-button" type="button" disabled={!images.length || busy} onClick={checkProduct}>
            {busy ? <><LoaderCircle className="spin" size={18} /> {t.scan.checking}{elapsed > 0 ? ` · ${elapsed}s` : ''}</> : <>{t.scan.checkProduct} <ChevronRight size={18} /></>}
          </button>
        </div>
        {busy && <div className="progress-note" role="status">{slow ? t.scan.wakingServer : t.scan.readingLabel}</div>}
        {error && <div className="inline-alert error-alert" role="alert"><AlertTriangle size={18} /><span>{error}</span>{!busy && images.length > 0 && <button className="text-button" onClick={checkProduct}>{t.common.retry}</button>}</div>}
      </details>
    </div>
  )
}
