import { useEffect, useState } from 'react'
import { Check, Copy, Download, FileText } from 'lucide-react'
import { AUTHORITIES } from '../config/authorities.js'
import { translateReason, useLanguage } from '../i18n.js'

function buildComplaintDraft({ extracted, verdict, reasons, locationNote, lang, t }) {
  const today = new Date().toISOString().slice(0, 10)
  const d = t.complaint.draft
  const product = extracted?.product_name || t.common.notFound
  const batch = extracted?.batch_no || t.common.notFound
  const mfg = extracted?.mfg_date || t.common.notFound
  const exp = extracted?.exp_date || t.common.notFound
  const verdictText = t.scan.verdicts[verdict] || verdict || 'UNREADABLE'
  const reasonLines = (reasons && reasons.length > 0 ? reasons : [d.noReason])
    .map((item) => `- ${translateReason(item, lang)}`)
    .join('\n')

  const lines = [
    d.subject,
    `${d.date}: ${today}`,
    '',
    d.salutation,
    '',
    d.intro,
    '',
    `${d.product}: ${product}`,
    `${d.batch}: ${batch}`,
    `${d.mfg}: ${mfg}`,
    `${d.exp}: ${exp}`,
    `${d.summary}: ${verdictText}`,
    ...(locationNote.trim() ? [`${d.locationNote}: ${locationNote.trim()}`] : []),
    '',
    d.reasonsTitle,
    reasonLines,
    '',
    d.closing,
  ]
  return lines.join('\n')
}

export default function ComplaintPanel({ result }) {
  const { lang, t } = useLanguage()
  const [locationNote, setLocationNote] = useState('')
  const [text, setText] = useState('')
  const [manuallyEdited, setManuallyEdited] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!manuallyEdited && result) {
      setText(
        buildComplaintDraft({
          extracted: result.extracted,
          verdict: result.verdict,
          reasons: result.reasons,
          locationNote,
          lang,
          t,
        }),
      )
    }
  }, [result, locationNote, manuallyEdited, lang, t])

  function handleNoteChange(value) {
    setLocationNote(value)
    if (manuallyEdited) {
      setManuallyEdited(false)
    }
  }

  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  function downloadDraft() {
    const today = new Date().toISOString().slice(0, 10)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `khati-complaint-${today}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <section className="complaint-panel" aria-label={t.complaint.title}>
      <div className="complaint-header">
        <div>
          <h4><FileText size={16} /> {t.complaint.title}</h4>
          <p>{t.complaint.subtitle}</p>
        </div>
      </div>

      <label className="complaint-field">
        <span>{t.complaint.locationNoteLabel}</span>
        <input
          type="text"
          value={locationNote}
          onChange={(event) => handleNoteChange(event.target.value)}
          placeholder={t.complaint.locationNotePlaceholder}
          maxLength={200}
        />
      </label>

      <label className="complaint-field">
        <span>{t.complaint.draftLabel}</span>
        <textarea
          rows={11}
          value={text}
          onChange={(event) => {
            setManuallyEdited(true)
            setText(event.target.value)
          }}
        />
      </label>

      <div className="complaint-actions">
        <button type="button" className="button button-secondary" onClick={copyDraft}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
          {copied ? t.complaint.copied : t.complaint.copy}
        </button>
        <button type="button" className="button button-primary" onClick={downloadDraft}>
          <Download size={16} />
          {t.complaint.download}
        </button>
      </div>

      <div className="authorities-box">
        <h5>{t.complaint.whereToSend}</h5>
        <ul>
          {AUTHORITIES.map((auth) => (
            <li key={auth.id}>
              <strong>{auth.name}</strong>
              <span>{auth.hotline} · {auth.contact}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
