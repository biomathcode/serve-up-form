import { firstTurnDecisions } from './intake.js'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { VoiceBeam, useMicrophone } from 'voice-glow'
import { ThinkingOrb } from 'thinking-orbs'
import siteQr from './serve-up-qr.svg?url'
import {
  applicationFields,
  captureMessage,
  fieldQuickChoices,
  fields,
  nextPersonalQuestion,
  nextQuestion,
  personalPromptOrder,
  redact,
} from './conversation'
import { copy } from './copy'
import {
  addressDetailKeys,
  bankDetailKeys,
  details,
  extractAadhaarCandidate,
  formatAadhaarDigits,
  identityDetailKeys,
  maskAadhaarDigits,
  normalizeDigits,
  optionalFields,
  personalDetailKeys,
  schemeOptionalFields,
  validateDetailValue,
} from './application-details'
import { checkAadhaar } from './aadhaar'
import { indianStatesAndUTs } from './locations'
import { getPiiLabelTheme, inspectDraft, segmentTextWithSpans } from './pii-core'
import { findService, serviceCategories, services } from './services'
import './style.css'

const icons = {
  brand: <><path d="M4 12h2m3-5v10m3-14v18m3-14v10m3-5h2" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3" /><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  send: <path d="M12 19V5m-6 6 6-6 6 6" />,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9Zm0 0v7h7" /><path d="M8 15h8" /></>,
  history: <><path d="M4 4v5h5M4.5 9a8 8 0 1 1-.1 6" /><path d="M12 8v5l3 2" /></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  chevron: <path d="m7 10 5 5 5-5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  audio: <><path d="m3 9 4 0 5-4v14l-5-4H3z" /><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  eye: <><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" /><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.4 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" /><path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.6 7 10 7a9.74 9.74 0 0 0 5.39-1.61" /><path d="m2 2 20 20" /></>,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
  check: <path d="m5 13 4 4L19 7" />,
  reset: <><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>,
}

function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name]}
    </svg>
  )
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const locales = ['en', 'hi', 'ta', 'te']

const PII_SAMPLES = [
  {
    id: 'hi',
    label: 'हिन्दी · Phone & Email',
    text: 'नमस्ते, मेरा नाम अनीता कुलकर्णी है। मेरा मोबाइल नंबर 98204 51763 है और ईमेल anita.k@example.in है।',
  },
  {
    id: 'hinglish',
    label: 'Hinglish · PAN, Bank & IFSC',
    text: 'Sir, mera PAN BXQPK4821M hai aur account number 50100234567812, IFSC HDFC0004521. Kripya update kar dijiye.',
  },
  {
    id: 'ta',
    label: 'தமிழ் · Aadhaar & Address',
    text: 'என் பெயர் முருகன் செல்வம். என் ஆதார் எண் 4521 8890 2316, முகவரி 14, காந்தி தெரு, மதுரை 625001.',
  },
  {
    id: 'te',
    label: 'తెలుగు · Name & district',
    text: 'నా పేరు లక్ష్మి దేవి. నా గ్రామం: అమరావతి. జిల్లా: గుంటూరు. రాష్ట్రం: ఆంధ్రప్రదేశ్.',
  },
]

function detailTheme(key) {
  const { bg, border, ink } = getPiiLabelTheme(key)
  return { '--pii-bg': bg, '--pii-border': border, '--pii-ink': ink }
}

function detailLabel(key, index) {
  return fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key
}

function ConversationComposer({
  t,
  speakingGuide,
  draft,
  changeDraft,
  onSend,
  onMic,
  listening,
  onImport,
  onAudio,
  canPlay,
  playback,
  sendRef,
  inputRef,
  importRef,
  glow,
  onEngage,
  pii,
}) {
  const backdropRef = useRef(null)
  const [composing, setComposing] = useState(false)
  const [selection, setSelection] = useState({ start: -1, end: -1 })

  const segments = useMemo(() => segmentTextWithSpans(draft, pii.spans), [draft, pii.spans])
  const hasHighlightedBackdrop = Boolean(draft && pii.spans.length > 0 && !composing)

  const activeSpan = useMemo(() => {
    if (!pii.spans.length) return null
    if (selection.start >= 0) {
      return pii.spans.find(span => selection.start >= span.start && selection.end <= span.end) ?? null
    }
    return null
  }, [pii.spans, selection])

  useLayoutEffect(() => {
    const textarea = inputRef.current
    const backdrop = backdropRef.current
    if (!textarea || !backdrop) return

    const syncMetrics = () => {
      backdrop.style.width = `${textarea.clientWidth}px`
      backdrop.style.height = `${textarea.clientHeight}px`
      backdrop.scrollTop = textarea.scrollTop
      backdrop.scrollLeft = textarea.scrollLeft
    }

    syncMetrics()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(syncMetrics)
    observer.observe(textarea)
    return () => observer.disconnect()
  }, [draft, pii.spans.length, inputRef])

  function syncScroll(event) {
    if (!backdropRef.current) return
    backdropRef.current.scrollTop = event.currentTarget.scrollTop
    backdropRef.current.scrollLeft = event.currentTarget.scrollLeft
  }

  function updateSelection(event) {
    setSelection({
      start: event.currentTarget.selectionStart ?? -1,
      end: event.currentTarget.selectionEnd ?? -1,
    })
  }

  return (
    <VoiceBeam {...glow} className="voice-beam" theme="light" colorVariant="ocean" borderRadius={27} processingLevel={0.15}>
      <form className="composer" onSubmit={onSend}>
        <div className="composer-input">
          <div className="composer-editor">
            <div ref={backdropRef} className={hasHighlightedBackdrop ? 'composer-backdrop is-active' : 'composer-backdrop'} aria-hidden="true">
              {segments.map((seg, idx) => {
                if (seg.type !== 'entity') return seg.text
                const key = `${seg.start}-${seg.end}-${seg.label}`
                const isActive = activeSpan && activeSpan.start === seg.start && activeSpan.end === seg.end
                return (
                  <mark
                    key={`${key}-${idx}`}
                    className="pii-mark"
                    data-active={isActive ? 'true' : undefined}
                    style={detailTheme(seg.label)}
                  >
                    {seg.text}
                  </mark>
                )
              })}
              {draft.endsWith('\n') ? '\u200b' : ''}
            </div>
            <textarea
              ref={inputRef}
              className={hasHighlightedBackdrop ? 'has-highlights' : undefined}
              onPointerDown={onEngage}
              value={draft}
              onChange={event => changeDraft(event.target.value)}
              onScroll={syncScroll}
              onSelect={updateSelection}
              onClick={updateSelection}
              onKeyUp={updateSelection}
              onCompositionStart={() => setComposing(true)}
              onCompositionEnd={event => {
                setComposing(false)
                changeDraft(event.currentTarget.value)
              }}
              aria-label={t.input}
              aria-describedby={speakingGuide && !draft ? 'speaking-prompt' : undefined}
              placeholder={speakingGuide ? undefined : t.input}
              rows="3"
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form.requestSubmit()
                }
              }}
            />
          </div>
          {speakingGuide && !draft && (
            <div className="speaking-prompt" id="speaking-prompt">
              {t.speakingPrompt.map(([lead, blank, end], index) => (
                <span className="speaking-line" style={{ '--prompt-delay': index * 700 + 'ms' }} key={lead}>
                  {lead}<span className="speaking-blank">[<span>{blank}</span>]</span>{end}{index < t.speakingPrompt.length - 1 ? (index === 0 ? '.' : ',') : '.'}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="composer-toolbar">
          <button className="icon-button" type="button" ref={importRef} onClick={onImport} title={t.import} aria-label={t.import}>
            <Icon name="file" />
          </button>
          {canPlay && (
            <button className="icon-button" type="button" onClick={onAudio} aria-pressed={playback} title={t.audio} aria-label={t.audio}>
              <Icon name="audio" />
            </button>
          )}
          <span className="composer-status-mini">
            <span className="composer-hint-text">{t.composerHint}</span>
          </span>
          <span className="spacer" />
            <button
              className="icon-button mic"
              type="button"
              aria-pressed={listening}
              onClick={onMic}
              title={listening ? t.stop : t.mic}
              aria-label={listening ? t.stop : t.mic}
            >
              <Icon name={listening ? 'stop' : 'mic'} />
            </button>
          <button className="icon-button send" type="submit" ref={sendRef} disabled={!draft.trim()} title={t.send} aria-label={t.send}>
            <Icon name="send" />
          </button>
        </div>
      </form>
    </VoiceBeam>
  )
}

function printFilledForm(sheet) {
  document.querySelector('iframe[data-print-sheet]')?.remove()
  const frame = document.createElement('iframe')
  frame.dataset.printSheet = ''
  frame.title = sheet.getAttribute('aria-label')
  frame.tabIndex = -1
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;border:0;pointer-events:none'
  document.body.appendChild(frame)
  const { contentDocument: page, contentWindow: printWindow } = frame
  page.title = 'Serve Up'
  page.documentElement.lang = document.documentElement.lang
  const style = page.createElement('style')
  style.textContent = `
    @page { size: A4; margin: 18mm; }
    body { margin: 0; color: #201d24; font-family: system-ui, sans-serif; font-size: 11.5pt; }
    .sheet-brand { font-weight: 700; color: #4e3a66; }
    h3 { margin: 2mm 0 8mm; font-size: 19pt; }
    .sheet-section-title { margin: 7mm 0 3mm; font-size: 10.5pt; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #4e3a66; }
    dl { margin: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
    dl > div { break-inside: avoid; }
    dt { color: #393541; font-size: 9.5pt; }
    dd { margin: 1.5mm 0 0; border: 1px solid #aaa; border-radius: 1.5mm; padding: 2.5mm 3mm; overflow-wrap: anywhere; }
  `
  page.head.append(style)
  const copyNode = page.importNode(sheet, true)
  copyNode.hidden = false
  page.body.append(copyNode)
  printWindow.addEventListener('afterprint', () => frame.remove(), { once: true })
  printWindow.focus()
  printWindow.print()
}

function AadhaarPanel({
  t,
  index,
  aadhaarRaw,
  onChangeAadhaar,
  aadhaarCheck,
  aadhaarName,
  applicantName,
  onChangeField,
  aadhaarMobileLinked,
  includeFullAadhaar,
  onToggleIncludeFullAadhaar,
}) {
  const [visible, setVisible] = useState(false)
  const digits = normalizeDigits(aadhaarRaw).replace(/\D/g, '').slice(0, 12)
  const displayValue = visible ? formatAadhaarDigits(digits) : digits

  const badgeClass = aadhaarCheck?.status === 'passed'
    ? 'aadhaar-badge is-pass'
    : aadhaarCheck?.status === 'checksum'
      ? 'aadhaar-badge is-warn'
      : 'aadhaar-badge'

  return (
    <div className="aadhaar-card">
      <div className="aadhaar-card-head">
        <div>
          <strong>{t.aadhaarNumberLabel}</strong>
          <p className="field-hint">{t.aadhaarHint}</p>
        </div>
        {aadhaarCheck && (
          <span role="status" className={badgeClass}>
            {aadhaarCheck.status === 'passed' && <><Icon name="check" size={14} /> {t.aadhaarValidBadge(aadhaarCheck.lastFour)}</>}
            {aadhaarCheck.status === 'checksum' && t.aadhaarInvalidBadge}
            {aadhaarCheck.status === 'format' && t.aadhaarFormatBadge}
          </span>
        )}
      </div>

      <div className="aadhaar-entry">
        <input
          type={visible ? 'text' : 'password'}
          inputMode="numeric"
          autoComplete="off"
          maxLength={14}
          value={displayValue}
          placeholder={visible ? '2345 6789 0123' : '••••••••••••'}
          aria-label={t.aadhaarNumberLabel}
          onChange={event => onChangeAadhaar(event.target.value)}
        />
        <button
          type="button"
          className="icon-pill-btn"
          onClick={() => setVisible(v => !v)}
          title={visible ? t.aadhaarHide : t.aadhaarShow}
          aria-label={visible ? t.aadhaarHide : t.aadhaarShow}
          aria-pressed={visible}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} size={17} />
        </button>
        {digits.length > 0 && (
          <button type="button" className="text-button" onClick={() => onChangeAadhaar('')}>
            {t.aadhaarClear}
          </button>
        )}
      </div>

      <div className="form-grid-two">
        <label className="form-field">
          <span className="field-label-row">
            <span>{details.aadhaarName.labels[index]}</span>
            {applicantName && aadhaarName !== applicantName && (
              <button type="button" className="mini-link-btn" onClick={() => onChangeField('aadhaarName', applicantName)}>
                {t.sameAsName}
              </button>
            )}
          </span>
          <input
            type="text"
            value={aadhaarName}
            maxLength={80}
            onChange={event => onChangeField('aadhaarName', event.target.value)}
          />
        </label>

        <label className="form-field">
          <span>{details.aadhaarMobileLinked.labels[index]}</span>
          <select
            value={details.aadhaarMobileLinked.options.find(pair => pair.includes(aadhaarMobileLinked))?.[0] ?? ''}
            onChange={event => {
              const pair = details.aadhaarMobileLinked.options.find(p => p[0] === event.target.value)
              onChangeField('aadhaarMobileLinked', pair ? pair[index] : '')
            }}
          >
            <option value="">{t.selectDetail}</option>
            {details.aadhaarMobileLinked.options.map(pair => (
              <option key={pair[0]} value={pair[0]}>{pair[index]}</option>
            ))}
          </select>
        </label>
      </div>

      {digits.length === 12 && (
        <label className="consent-checkbox">
          <input
            type="checkbox"
            checked={includeFullAadhaar}
            onChange={event => onToggleIncludeFullAadhaar(event.target.checked)}
          />
          <span>{t.aadhaarIncludeFull}</span>
        </label>
      )}
    </div>
  )
}

function VoiceTranscript({ text }) {
  return (
    <p className="voice-transcript" aria-hidden="true">
      {text.split(/(\s+)/).map((word, index) => /^\s+$/.test(word)
        ? word
        : <span className="voice-transcript-word" key={`${index}-${word}`}>{word}</span>)}
    </p>
  )
}

function ServeUpExperience() {
  const [language, setLanguage] = useState('en')
  const [draft, setDraft] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const templateSearch = useRef(null)
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [typing, setTyping] = useState(false)
  const [listening, setListening] = useState(false)
  const [voicePreview, setVoicePreview] = useState('')
  const [working, setWorking] = useState(false)
  const [response, setResponse] = useState({ kind: 'ready' })
  const [decision, setDecision] = useState(null)
  const [muted, setMuted] = useState(false)
  const [pdfUrl, setPdfUrl] = useState('')
  const [showPdf, setShowPdf] = useState(false)
  const [serviceId, setServiceId] = useState(null)
  const [manualWorkspace, setManualWorkspace] = useState(false)
  const [model, setModel] = useState('jev')
  const [activeTab, setActiveTab] = useState('form')
  const [savedFields, setSavedFields] = useState([])
  const [values, setValues] = useState({})
  const [personalGuideMode, setPersonalGuideMode] = useState(false)
  const [skippedPersonal, setSkippedPersonal] = useState([])
  const [aadhaarRaw, setAadhaarRaw] = useState('')
  const [includeFullAadhaar, setIncludeFullAadhaar] = useState(false)
  const [maskBankAccount, setMaskBankAccount] = useState(true)
  const [showBankAccount, setShowBankAccount] = useState(false)
  const [checkedDocs, setCheckedDocs] = useState({})
  const [copiedSummary, setCopiedSummary] = useState(false)
  const [history, setHistory] = useState([])
  const [notice, setNotice] = useState('')
  const [imported, setImported] = useState(null)
  const [modal, setModal] = useState('')
  const [playback, setPlayback] = useState(false)
  const [quiet, setQuiet] = useState(reducedMotion.matches)

  const mic = useMicrophone({ constraints: { echoCancellation: true } })
  const t = copy[language]
  const index = locales.indexOf(language)
  const pii = useMemo(() => inspectDraft(draft, index), [draft, index])
  const service = services[serviceId]
  const example = service?.example[index] ?? t.objectiveExample
  const visibleSavedFields = savedFields.filter(key => key !== 'need')
  const savedMessage = visibleSavedFields.length
    ? t.savedDetails(new Intl.ListFormat(language).format(visibleSavedFields.map(key => fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key)))
    : ''

  const input = useRef(null)
  const send = useRef(null)
  const importButton = useRef(null)
  const file = useRef(null)
  const dialog = useRef(null)
  const chatLog = useRef(null)
  const composerPosition = useRef(null)
  const composerSurface = useRef(null)
  const locationRetry = useRef(null)
  const printSheet = useRef(null)
  const draftValue = useRef('')
  const greeted = useRef(false)
  const current = useRef({ values: {}, question: null, serviceId: null })
  const serial = useRef(Promise.resolve())
  const pending = useRef(0)
  const revision = useRef(0)
  const activity = useRef(null)
  const recognizer = useRef(null)
  const micPending = useRef(false)
  const audio = useRef(null)
  const meter = useRef(null)
  const audioRevision = useRef(0)

  const started = manualWorkspace || history.length > 0 || working || response.kind !== 'ready'
  const keys = applicationFields(serviceId)
  const schemeOptKeys = schemeOptionalFields(serviceId)

  const aadhaarDigits = useMemo(() => normalizeDigits(aadhaarRaw).replace(/\D/g, '').slice(0, 12), [aadhaarRaw])
  const aadhaarCheck = useMemo(() => {
    if (!aadhaarDigits.length) return null
    if (aadhaarDigits.length < 12) return { status: 'format' }
    return checkAadhaar(aadhaarDigits)
  }, [aadhaarDigits])

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return Object.entries(services).filter(([id, item]) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false
      if (!q) return true
      const haystack = [id, item.category, ...item.title, ...item.summary, ...item.objective].join(' ').toLowerCase()
      return haystack.includes(q)
    })
  }, [searchQuery, selectedCategory])

  const pdfValues = useMemo(() => {
    const result = { ...values }
    for (const key of optionalFields(serviceId)) {
      const val = values[key]?.value
      const option = details[key]?.options?.find(pair => pair.includes(val))
      if (val !== undefined) {
        result[key] = { value: validateDetailValue(key, val) ? (option?.[index] ?? val) : '' }
      }
    }
    return result
  }, [values, serviceId, index])

  const missingFields = keys.filter(key => !values[key]?.value?.trim())
  const filledCoreCount = keys.length - missingFields.length

  const visibleCoreKeys = keys.filter(key => key !== 'need')
  const visibleCoreFilled = visibleCoreKeys.filter(key => values[key]?.value?.trim()).length

  const nonEmptyTotal = Object.values(pdfValues).filter(v => v?.value?.trim()).length
  const readyForPdf = (response.kind === 'complete' && missingFields.length === 0 && !working) ||
    (started && missingFields.length === 0 && filledCoreCount > 0) ||
    (manualWorkspace && nonEmptyTotal >= 1)

  const heading = item => {
    if (item.kind === 'clarifying') return item.retry ? t.locationRetry[item.field] : fields[item.field]?.[index + 4] ?? ''
    if (item.kind === 'complete' && item.identityReminder) return t.complete + ' ' + t.identityReminder
    return t[item.kind] ?? ''
  }

  const audioKey = item => item.kind === 'clarifying' ? item.field + (item.retry ? '-retry' : '') :
    item.kind === 'complete' && item.identityReminder ? 'complete-identity' : item.kind
  const clipKey = audioKey(response)
  const clips = import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' })
  const promptClip = key => clips['./audio/' + language + '-' + key + '.mp3']
  const clip = clipKey !== 'listening' && promptClip(clipKey)
  const spokenText = response.kind !== 'listening' ? heading(response) : ''
  const canSpeak = Boolean(clip || (spokenText && typeof window !== 'undefined' && 'speechSynthesis' in window))

  const quickChoices = useMemo(() => {
    if (response.kind !== 'clarifying' || !response.field) return []
    const list = fieldQuickChoices[response.field]
    return list ? list.map(pair => pair[index]) : []
  }, [response, index])

  useEffect(() => {
    const update = () => setQuiet(reducedMotion.matches)
    reducedMotion.addEventListener('change', update)
    return () => {
      reducedMotion.removeEventListener('change', update)
      clearTimeout(activity.current)
      recognizer.current?.abort()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      audio.current?.source?.stop()
      audio.current?.context.close().catch(() => { })
    }
  }, [])

  function stopAudio() {
    audioRevision.current += 1
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    if (audio.current?.source) {
      const { source } = audio.current
      audio.current.source = null
      source.stop()
    }
    setPlayback(false)
  }

  function prepareAudio() {
    if (!audio.current) {
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      const frames = new Uint8Array(analyser.fftSize)
      analyser.connect(context.destination)
      meter.current = () => {
        analyser.getByteTimeDomainData(frames)
        let power = 0
        for (const sample of frames) power += ((sample - 128) / 128) ** 2
        return Math.min(1, Math.sqrt(power / frames.length) * 4)
      }
      audio.current = { context, analyser, source: null }
    }
    void audio.current.context.resume().catch(() => { })
  }

  function unlockAudio() {
    try { prepareAudio() } catch { /* Voice playback is optional when audio is unavailable. */ }
  }

  async function playAudio(url, fallbackText) {
    if (listening || typing) return
    stopAudio()
    const id = audioRevision.current
    if (!url) {
      if (!fallbackText || typeof window === 'undefined' || !('speechSynthesis' in window)) return
      try {
        const utterance = new SpeechSynthesisUtterance(fallbackText)
        utterance.lang = language + '-IN'
        utterance.onstart = () => { if (id === audioRevision.current) setPlayback(true) }
        utterance.onend = () => { if (id === audioRevision.current) setPlayback(false) }
        utterance.onerror = () => { if (id === audioRevision.current) setPlayback(false) }
        window.speechSynthesis.speak(utterance)
      } catch {
        setPlayback(false)
      }
      return
    }
    try {
      prepareAudio()
      const { context, analyser } = audio.current
      await context.resume()
      const reply = await fetch(url)
      if (id !== audioRevision.current) return
      if (!reply.ok) throw new Error('Prompt audio unavailable')
      const buffer = await context.decodeAudioData(await reply.arrayBuffer())
      if (id !== audioRevision.current) return
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(analyser)
      source.onended = () => {
        source.disconnect()
        if (audio.current?.source === source) {
          audio.current.source = null
          setPlayback(false)
        }
      }
      audio.current.source = source
      source.start()
      setPlayback(true)
    } catch {
      if (id === audioRevision.current) void playAudio(null, fallbackText)
    }
  }

  function changeDraft(value) {
    stopAudio()
    draftValue.current = value
    setDraft(value)
    setNotice('')
    setTyping(true)
    clearTimeout(activity.current)
    activity.current = setTimeout(() => setTyping(false), 380)
  }

  function applyAadhaarValue(rawInput, { notify = false } = {}) {
    const cleanDigits = normalizeDigits(rawInput).replace(/\D/g, '').slice(0, 12)
    setAadhaarRaw(cleanDigits)
    setPdfUrl('')
    if (!cleanDigits) {
      setValues(prev => {
        const next = { ...prev }
        delete next.aadhaarMasked
        current.current.values = next
        return next
      })
      return
    }
    if (cleanDigits.length === 12) {
      const check = checkAadhaar(cleanDigits)
      const statusText = check.status === 'passed'
        ? `${maskAadhaarDigits(cleanDigits)} (${t.aadhaarValidBadge(check.lastFour).split('·')[0].trim()})`
        : `${maskAadhaarDigits(cleanDigits)} (${t.aadhaarInvalidBadge})`
      setValues(prev => {
        const next = { ...prev, aadhaarMasked: { value: statusText, origin: 'form' } }
        current.current.values = next
        return next
      })
      if (notify) {
        setNotice(check.status === 'passed' ? t.aadhaarCapturedNote(check.lastFour) : t.aadhaarCapturedWarn(check.lastFour))
      }
    } else {
      setValues(prev => {
        const next = { ...prev, aadhaarMasked: { value: '•••• •••• ••••', origin: 'form' } }
        current.current.values = next
        return next
      })
    }
  }

  function updateFormField(key, rawValue) {
    setPdfUrl('')
    let cleaned = rawValue
    if (details[key]?.digits) {
      cleaned = normalizeDigits(rawValue).replace(/[^0-9]/g, '').slice(0, details[key].maxLength ?? 6)
    } else if (key === 'mobile') {
      cleaned = normalizeDigits(rawValue).replace(/\D/g, '').slice(0, 10)
    } else if (key === 'bankAccount') {
      cleaned = normalizeDigits(rawValue).replace(/\D/g, '').slice(0, 18)
    } else if (details[key]?.uppercase) {
      cleaned = redact(rawValue).toUpperCase().slice(0, details[key].maxLength ?? 20)
    } else {
      cleaned = redact(rawValue)
    }

    const nextValues = { ...current.current.values }
    if (cleaned.trim()) {
      nextValues[key] = { value: cleaned, origin: 'form' }
    } else {
      delete nextValues[key]
    }
    current.current.values = nextValues
    setValues(nextValues)

    if (serviceId || manualWorkspace) {
      const nextCore = nextQuestion(nextValues, serviceId)
      if (!nextCore && missingFields.length <= 1 && response.kind === 'clarifying' && response.field === key) {
        current.current.question = null
        setResponse({ kind: 'complete', identityReminder: Boolean(services[serviceId]?.officialIdentity) })
      }
    }
  }

  function finishMic() {
    const recognition = recognizer.current
    recognizer.current = null
    if (recognition) {
      recognition.onend = null
      recognition.onresult = null
      recognition.onerror = null
      recognition.onstart = null
      recognition.abort()
    }
    mic.stop()
    setListening(false)
    setVoicePreview('')
  }

  async function toggleMic() {
    if (listening) {
      recognizer.current?.stop()
      return
    }
    if (micPending.current) return
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition || !mic.supported) {
      setNotice(t.micError)
      input.current?.focus()
      return
    }
    stopAudio()
    unlockAudio()
    micPending.current = true
    try {
      const stream = await mic.start()
      if (!stream) throw new Error('Microphone unavailable')
      const recognition = new Recognition()
      recognition.lang = language + '-IN'
      recognition.continuous = false
      recognition.interimResults = !started
      let receivedSpeech = false
      recognition.onstart = () => { setListening(true); setNotice('') }
      recognition.onresult = event => {
        if (!started) {
          const preview = Array.from(event.results, result => result[0].transcript.trim()).join(' ').trim()
          // Interim recognition can expose an identifier before all its digits arrive.
          setVoicePreview(redact(preview).replace(/\p{Nd}/gu, '•'))
        }
        const text = Array.from(event.results).slice(event.resultIndex).filter(result => result.isFinal)
          .map(result => result[0].transcript.trim()).filter(Boolean).join(' ')
        if (text) {
          receivedSpeech = true
          const cur = draftValue.current.trimEnd()
          draftValue.current = cur ? cur + ' ' + text : text
          setDraft(draftValue.current)
        }
      }
      recognition.onend = () => {
        finishMic()
        if (receivedSpeech) submitMessage(draftValue.current)
      }
      recognition.onerror = () => {
        setNotice(t.micError)
        finishMic()
      }
      recognizer.current = recognition
      recognition.start(stream.getAudioTracks()[0])
    } catch {
      setNotice(t.micError)
      finishMic()
    } finally {
      micPending.current = false
    }
  }

  useEffect(() => {
    if (!decision || typing || listening || working || decision.id !== revision.current) return
    const { item } = decision
    setResponse(item)
    if (!item.silent) setHistory(log => [...log, { item }])
    setDecision(null)
    const key = audioKey(item)
    const promptUrl = promptClip(key)
    if (!item.silent && !muted && draftValue.current.trim() === '') {
      void playAudio(promptUrl, heading(item))
    }
  }, [decision, listening, typing, working, muted, language])

  useEffect(() => {
    if (chatLog.current) chatLog.current.scrollTop = chatLog.current.scrollHeight
  }, [history, working, listening])

  useEffect(() => {
    if (!readyForPdf) {
      setPdfUrl('')
      return
    }
    let cancelled = false
    let url
    const timer = setTimeout(() => {
      import('./documents').then(async ({ createApplicationPdf }) => {
        const blob = await createApplicationPdf(pdfValues, serviceId, index, {
          includeFullAadhaar: includeFullAadhaar && aadhaarDigits.length === 12,
          fullAadhaar: aadhaarDigits,
          maskBankAccount,
        })
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setPdfUrl(url)
      }).catch(() => {
        if (!cancelled) setNotice(t.exportError)
      })
    }, 240)
    return () => {
      cancelled = true
      clearTimeout(timer)
      if (url) URL.revokeObjectURL(url)
    }
  }, [readyForPdf, pdfValues, serviceId, index, includeFullAadhaar, aadhaarDigits, maskBankAccount, t.exportError])

  useLayoutEffect(() => {
    const previous = composerPosition.current
    composerPosition.current = null
    const surface = composerSurface.current
    if (!started || quiet || !previous || !surface?.animate) return
    const currentRect = surface.getBoundingClientRect()
    const x = previous.left - currentRect.left
    const y = previous.top - currentRect.top
    const width = currentRect.width ? previous.width / currentRect.width : 1
    if (Math.abs(x) + Math.abs(y) < 2 && Math.abs(width - 1) < 0.01) return
    const motion = surface.animate([
      { transformOrigin: 'top left', transform: `translate(${x}px, ${y}px) scaleX(${width})` },
      { transformOrigin: 'top left', transform: 'none' },
    ], { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' })
    return () => motion.cancel()
  }, [started, quiet])

  function enqueue(task, { forcePersonalGuide, skipped = skippedPersonal } = {}) {
    if (!started && !quiet) composerPosition.current = composerSurface.current?.getBoundingClientRect() ?? null
    const id = ++revision.current
    pending.current += 1
    setWorking(true)
    serial.current = serial.current.then(async () => {
      await new Promise(resolve => setTimeout(resolve, 160))
      const result = await task(current.current)
      const activeServiceId = result.serviceId ?? current.current.serviceId
      const addressKeys = ['village', 'district', 'state']
      const localityChanged = ['village', 'district'].some(key => result.values[key]?.value !== current.current.values[key]?.value)
      if (localityChanged && result.values.state?.origin === 'laya') delete result.values.state
      const addressChanged = localityChanged || result.values.state?.value !== current.current.values.state?.value
      if (!result.initialIntake && model === 'laya' && addressChanged && result.values.village?.value && id === revision.current) {
        try {
          const address = Object.fromEntries(addressKeys.map(key => [key, result.values[key]?.value || '']))
          const reply = await fetch('/api/laya', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ language, ...address }),
            signal: AbortSignal.timeout(78000),
          })
          if (!reply.ok) throw new Error('Laya unavailable')
          const resolution = await reply.json()
          if (id === revision.current && resolution.status === 'candidate' && !address.state &&
              resolution.district?.toLowerCase() === address.district.trim().toLowerCase() && resolution.state) {
            result.values.state = { value: resolution.state, origin: 'laya' }
          }
        } catch {
          if (id === revision.current) setNotice(t.layaUnavailable)
        }
      }
      const fallback = nextQuestion(result.values, activeServiceId)
      const missing = applicationFields(activeServiceId).filter(field => !result.values[field]?.value?.trim())
      const changedCore = applicationFields(activeServiceId).filter(field => result.values[field]?.value &&
        result.values[field].value !== current.current.values[field]?.value)
      const changedAll = Object.keys(result.values).filter(field => result.values[field]?.value &&
        result.values[field].value !== current.current.values[field]?.value)

      let question = fallback
      if (!result.initialIntake && model === 'jev' && fallback !== 'need' && missing.length > 1 && changedCore.length && id === revision.current) {
        try {
          const reply = await fetch('/api/question', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ missing, focus: fallback, service: activeServiceId, recent: changedCore }),
            signal: AbortSignal.timeout(2400),
          })
          const choice = reply.ok && (await reply.json()).question
          if (missing.includes(choice)) question = choice
        } catch {
          // Local deterministic routing works offline or on static hosting.
        }
      }

      const usePersonalGuide = forcePersonalGuide ?? personalGuideMode
      if (!question && usePersonalGuide) {
        question = nextPersonalQuestion(result.values, skipped)
      }

      const retry = Boolean(question && question === current.current.question &&
        Object.hasOwn(t.locationRetry, question))
      const silent = (retry && locationRetry.current === question) || (question === 'need' && current.current.question === 'need')
      locationRetry.current = retry ? question : null
      current.current = { values: result.values, question, serviceId: activeServiceId }
      setValues(result.values)
      setServiceId(activeServiceId)
      if (id !== revision.current) return
      setSavedFields(changedAll.slice(0, 5))
      const item = question
        ? { kind: 'clarifying', field: question, retry, silent }
        : { kind: 'complete', identityReminder: Boolean(services[activeServiceId]?.officialIdentity) }
      if (result.imported) setHistory(log => [...log, { item: { kind: 'imported' } }])
      setDecision({ id, item })
    }).finally(() => {
      pending.current -= 1
      if (!pending.current) setWorking(false)
    })
  }

  function onSend(event) {
    event.preventDefault()
    unlockAudio()
    submitMessage(draftValue.current)
  }

  function submitMessage(message) {
    const rawTrimmed = message.trim()
    const text = redact(rawTrimmed)
    if (!text) return

    const aadhaarHit = extractAadhaarCandidate(rawTrimmed)
    if (aadhaarHit) {
      applyAadhaarValue(aadhaarHit.digits, { notify: true })
    }

    const submitted = inspectDraft(rawTrimmed, index)
    const detectedLabels = Array.from(new Set(submitted.spans.map(span => span.label).filter(label => label !== 'need')))
    const piiUpdates = submitted.updates

    finishMic()
    stopAudio()
    draftValue.current = ''
    setDraft('')
    setTyping(false)
    if (!aadhaarHit) setNotice('')
    setHistory(log => [...log, { text, piiLabels: detectedLabels }])
    enqueue(async memory => {
      const captured = captureMessage(rawTrimmed, memory, index)
      if (!memory.serviceId && !memory.question && !Object.keys(memory.values).length) {
        await firstTurnDecisions(model, text, captured, index)
        captured.initialIntake = true
      }
      const mergedValues = { ...captured.values }
      for (const [k, val] of Object.entries(piiUpdates)) {
        if (!mergedValues[k]?.value?.trim()) mergedValues[k] = { value: val, origin: 'pii' }
      }
      if (aadhaarHit) {
        mergedValues.aadhaarMasked = {
          value: aadhaarHit.status === 'passed'
            ? `${aadhaarHit.masked} (${t.aadhaarValidBadge(aadhaarHit.lastFour).split('·')[0].trim()})`
            : `${aadhaarHit.masked} (${t.aadhaarInvalidBadge})`,
          origin: 'conversation',
        }
      }
      return { ...captured, values: mergedValues }
    })
    input.current?.focus({ preventScroll: true })
  }

  function chooseService(id) {
    finishMic()
    stopAudio()
    unlockAudio()
    const objective = services[id].objective[index]
    setHistory(log => [...log, { text: objective }])
    enqueue(memory => ({
      serviceId: id,
      values: { ...memory.values, need: { value: objective, origin: 'objective' } },
    }))
    input.current?.focus({ preventScroll: true })
  }

  function startPersonalGuidance() {
    setPersonalGuideMode(true)
    unlockAudio()
    enqueue(memory => ({ values: memory.values, serviceId: memory.serviceId }), { forcePersonalGuide: true })
  }

  function skipPersonalField(field) {
    const nextSkipped = [...skippedPersonal, field]
    setSkippedPersonal(nextSkipped)
    enqueue(memory => ({ values: memory.values, serviceId: memory.serviceId }), {
      forcePersonalGuide: true, skipped: nextSkipped,
    })
  }

  function resetApplication() {
    finishMic()
    stopAudio()
    revision.current += 1
    current.current = { values: {}, question: null, serviceId: null }
    locationRetry.current = null
    setServiceId(null)
    setManualWorkspace(false)
    setPersonalGuideMode(false)
    setSkippedPersonal([])
    setActiveTab('form')
    setValues({})
    setAadhaarRaw('')
    setIncludeFullAadhaar(false)
    setCheckedDocs({})
    setSavedFields([])
    setHistory([])
    setDecision(null)
    setResponse({ kind: 'ready' })
    setPdfUrl('')
    setShowPdf(false)
    setNotice('')
    setDraft('')
    draftValue.current = ''
  }

  function openModal(kind) {
    setModal(kind)
    if (!dialog.current.open) dialog.current.showModal()
  }

  async function loadFile(pdf) {
    if (!pdf) return
    try {
      const { readApplication } = await import('./documents')
      const answers = await readApplication(pdf)
      if (!Object.keys(answers).length) throw new Error('No matching fields')
      for (const answer of Object.values(answers)) answer.value = redact(answer.value)
      setImported({ answers, keep: {} })
      openModal('import')
    } catch {
      setNotice(t.pdfError)
    }
  }

  function acceptImport() {
    unlockAudio()
    const record = imported
    enqueue(memory => {
      const merged = { ...memory.values }
      for (const [key, answer] of Object.entries(record.answers)) {
        if (key === 'aadhaarNumber') continue
        if (!record.keep[key]) merged[key] = { ...answer, value: redact(answer.value).slice(0, 180) }
      }
      return { values: merged, imported: true, serviceId: memory.serviceId ?? findService(merged.need?.value ?? '') }
    })
    dialog.current.close()
  }

  async function copyDraftSummary() {
    const allDisplayKeys = [...keys, ...optionalFields(serviceId)]
    const seen = new Set()
    const lines = [
      `Serve Up — ${service?.title[index] ?? t.applicationDraft}`,
      '',
    ]
    for (const key of allDisplayKeys) {
      if (seen.has(key)) continue
      seen.add(key)
      let val = pdfValues[key]?.value?.trim()
      if (!val) continue
      if (key === 'aadhaarMasked' && includeFullAadhaar && aadhaarDigits.length === 12) {
        val = formatAadhaarDigits(aadhaarDigits)
      }
      if (key === 'bankAccount' && maskBankAccount && val.length > 4) {
        val = '••••••' + val.slice(-4)
      }
      const label = fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key
      lines.push(`${label}: ${val}`)
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopiedSummary(true)
      setTimeout(() => setCopiedSummary(false), 2000)
    } catch {
      setNotice(t.summaryCopied)
    }
  }

  const renderEditableField = (key, { isCore = false } = {}) => {
    const spec = details[key]
    const label = fields[key]?.[index] ?? spec?.labels?.[index] ?? key
    const rawValue = values[key]?.value ?? ''
    const isValid = validateDetailValue(key, rawValue)
    const isFilled = Boolean(rawValue.trim())

    if (spec?.options) {
      const selectedCanonical = spec.options.find(pair => pair.includes(rawValue))?.[0] ?? ''
      return (
        <label key={key} className={`form-field ${isFilled ? 'is-filled' : ''}`}>
          <span>{label}</span>
          <select
            value={selectedCanonical}
            onChange={event => {
              const pair = spec.options.find(p => p[0] === event.target.value)
              updateFormField(key, pair ? pair[index] : '')
            }}
          >
            <option value="">{t.selectDetail}</option>
            {spec.options.map(pair => (
              <option key={pair[0]} value={pair[0]}>{pair[index]}</option>
            ))}
          </select>
        </label>
      )
    }

    const coreQuickOptions = isCore && fieldQuickChoices[key] ? fieldQuickChoices[key].map(p => p[index]) : null
    const listId = key === 'state' ? 'indian-states-list' : coreQuickOptions ? `list-${key}` : undefined
    const isSensitiveBank = key === 'bankAccount'

    return (
      <label key={key} className={`form-field ${isFilled ? 'is-filled' : ''} ${!isValid ? 'is-invalid' : ''}`}>
        <span className="field-label-row">
          <span>{label}</span>
          {isSensitiveBank && (
            <button
              type="button"
              className="mini-link-btn"
              onClick={() => setShowBankAccount(s => !s)}
            >
              {showBankAccount ? t.aadhaarHide : t.aadhaarShow}
            </button>
          )}
        </span>
        <input
          type={isSensitiveBank && !showBankAccount ? 'password' : (spec?.inputMode === 'email' ? 'email' : 'text')}
          inputMode={spec?.inputMode}
          maxLength={spec?.maxLength ?? 180}
          placeholder={spec?.placeholder ?? (isCore ? t.awaitingAnswer : '')}
          list={listId}
          value={rawValue}
          aria-invalid={!isValid}
          onChange={event => updateFormField(key, event.target.value)}
        />
        {coreQuickOptions && (
          <datalist id={`list-${key}`}>
            {coreQuickOptions.map(opt => <option key={opt} value={opt} />)}
          </datalist>
        )}
        {!isValid && t.validationMessages?.[key] && (
          <span className="field-error" role="alert">{t.validationMessages[key]}</span>
        )}
      </label>
    )
  }

  const level = playback ? meter.current : typing ? 0.13 : 0
  const showPersonalNudge = started && missingFields.length === 0 && !personalGuideMode
  const nextPersonalRemaining = nextPersonalQuestion(values, skippedPersonal)

  const previewRows = useMemo(() => {
    const allKeys = [...keys, ...optionalFields(serviceId)].filter(key => key !== 'need')
    const seen = new Set()
    const rows = []
    for (const key of allKeys) {
      if (seen.has(key)) continue
      seen.add(key)
      let val = pdfValues[key]?.value?.trim() || ''
      if (key === 'aadhaarMasked' && includeFullAadhaar && aadhaarDigits.length === 12) {
        val = formatAadhaarDigits(aadhaarDigits)
      }
      if (key === 'bankAccount' && maskBankAccount && val.length > 4) {
        val = '••••••' + val.slice(-4)
      }
      if (!keys.includes(key) && !val) continue
      const label = fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key
      rows.push({ key, label, value: val, filled: Boolean(val) })
    }
    return rows
  }, [keys, serviceId, pdfValues, includeFullAadhaar, aadhaarDigits, maskBankAccount, index])

  return (
    <div
      className="experience"
      lang={language}
      onDragOver={event => {
        if (event.dataTransfer.types.includes('Files')) event.preventDefault()
      }}
      onDrop={event => {
        if (!event.dataTransfer.files.length) return
        event.preventDefault()
        void loadFile(event.dataTransfer.files[0])
      }}
    >
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark"><Icon name="brand" /></span>
          <span>Serve Up</span>
          <img className="site-qr" src={siteQr} width="48" height="48" alt={t.qrHome} />
        </div>
        <div className="utilities">
          {started && (
            <button type="button" className="utility-pill" onClick={resetApplication}>
              <Icon name="reset" size={16} />
              <span>{t.switchService}</span>
            </button>
          )}
          {history.length > 0 && (
            <button className="icon-button" aria-label={t.history} title={t.history} onClick={() => openModal('history')}>
              <Icon name="history" />
            </button>
          )}
          <label className="model-control">
            <span>{t.modelLabel}</span>
            <select value={model} onChange={event => setModel(event.target.value)}>
              <option value="jev">Jev</option>
              <option value="laya">Laya</option>
            </select>
          </label>
          <label className="language">
            <select
              aria-label="Language / भाषा / மொழி / భాష"
              value={language}
              onChange={event => {
                stopAudio()
                if (recognizer.current) finishMic()
                setLanguage(event.target.value)
                setNotice('')
                document.documentElement.lang = event.target.value
              }}
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="ta">தமிழ்</option>
              <option value="te">తెలుగు</option>
            </select>
            <Icon name="chevron" />
          </label>
        </div>
      </header>

      <main className={started ? 'conversation conversation-active' : 'conversation'}>
        {!started && (
          <div className="prompt">
            <VoiceBeam
              className="voice-beam home-voice-beam"
              theme="light"
              colorVariant="ocean"
              borderRadius={27}
              active={listening || playback}
              paused={quiet}
              stream={mic.stream}
              level={playback ? meter.current : 0}
              idle={0}
              strength={0.6}
            >
              <div className="prompt-panel voice-card" data-listening={listening}>
                <div className="voice-greeting">
                  <h1>{t.ready}</h1>
                </div>
                <p>{t.objectiveHint}</p>
                {listening && voicePreview && <VoiceTranscript text={voicePreview} />}
              </div>
            </VoiceBeam>
          </div>
        )}

        {started && (
          <section className="chat-area" aria-label={t.history}>
            <header className="chat-header">
              <div className="chat-title-group">
                <h1>{service?.title[index] ?? t.applicationDraft}</h1>
                {service && (
                  <span className="category-badge">
                    {serviceCategories.find(c => c.id === service.category)?.labels[index]}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="voice-toggle"
                aria-pressed={!muted}
                onClick={() => {
                  if (!muted) stopAudio()
                  else unlockAudio()
                  setMuted(!muted)
                }}
              >
                <Icon name="audio" />
                {muted ? t.voiceOff : t.voiceOn}
              </button>
            </header>
            <ol className="chat-log" ref={chatLog} role="log" aria-label={t.history}>
              {history.map((entry, i) => (
                <li key={i} className={entry.text ? 'chat-bubble from-user' : 'chat-bubble from-assistant'}>
                  <span className="bubble-speaker">{entry.text ? t.name : 'Serve Up'}</span>
                  <p>{entry.text || heading(entry.item)}</p>
                  {entry.piiLabels?.length > 0 && (
                    <div className="bubble-pii-tags" aria-label={t.piiTitle}>
                      {entry.piiLabels.map(label => (
                        <span key={label} className="bubble-pii-tag" style={detailTheme(label)}>
                          {detailLabel(label, index)}
                        </span>
                      ))}
                    </div>
                  )}
                </li>
              ))}
              {(working || listening) && (
                <li className="chat-bubble from-assistant chat-status">
                  <span aria-hidden="true">
                    <ThinkingOrb state={listening ? 'listening' : 'working'} size={20} paused={quiet} />
                  </span>
                  <p>{listening ? t.listening : t.processing}</p>
                </li>
              )}
            </ol>
            {showPersonalNudge && nextPersonalRemaining && (
              <div className="personal-nudge">
                <p>{t.personalPromptHint}</p>
                <button type="button" className="nudge-btn" onClick={startPersonalGuidance}>
                  {t.guidePersonalBtn} <Icon name="arrow" size={16} />
                </button>
              </div>
            )}
          </section>
        )}

        <div className="composer-area">
          {started && !serviceId && (
            <label className="quick-replies">
              <select aria-label={t.ready} value="" onChange={event => chooseService(event.target.value)}>
                <option value="" disabled>{fields.need[index + 4]}</option>
                {Object.entries(services).map(([id, option]) => (
                  <option key={id} value={id}>{option.title[index]}</option>
                ))}
              </select>
            </label>
          )}
          {started && quickChoices.length > 0 && (
            <div className="quick-replies" role="group" aria-label={t.quickChoicesLabel}>
              {quickChoices.map(choice => (
                <button
                  key={choice}
                  type="button"
                  className="quick-reply-chip"
                  onClick={() => {
                    unlockAudio()
                    submitMessage(choice)
                  }}
                >
                  {choice}
                </button>
              ))}
              {personalGuideMode && response.kind === 'clarifying' && personalPromptOrder.includes(response.field) && (
                <button
                  type="button"
                  className="quick-reply-chip is-muted"
                  onClick={() => skipPersonalField(response.field)}
                >
                  {t.skipQuestion}
                </button>
              )}
            </div>
          )}

          <p className="saved-feedback" role="status">
            {savedMessage && <><span aria-hidden="true">✓</span> {savedMessage}</>}
          </p>

          <div className="composer-surface" ref={composerSurface}>
            <ConversationComposer
              t={t}
              onEngage={() => {
                if (!started && !listening && !muted && !greeted.current) {
                  greeted.current = true
                  void playAudio(promptClip('ready'), t.ready)
                }
              }}
              speakingGuide={!started && !listening}
              draft={draft}
              changeDraft={changeDraft}
              onSend={onSend}
              onMic={toggleMic}
              listening={listening}
              onImport={() => file.current.click()}
              onAudio={() => playback ? stopAudio() : void playAudio(clip, spokenText)}
              canPlay={canSpeak}
              playback={playback}
              sendRef={send}
              inputRef={input}
              importRef={importButton}
              pii={pii}
              glow={{
                stream: mic.stream,
                level,
                processing: working && !typing && !listening && !playback && !quiet,
                paused: quiet,
                active: response.kind !== 'complete' || typing || listening || playback,
                idle: 0.24,
                strength: 0.75,
              }}
            />
          </div>

          <p className="notice" role="status">{notice}</p>

          {!started && (
            <section className="service-guide" aria-label={t.suggestions}>
              <div className="templates-toolbar">
                <div className="templates-title-row">
                  <h2 className="templates-heading">{t.suggestions}</h2>
                  <span className="templates-count" role="status">
                    {t.templatesCount(filteredServices.length, Object.keys(services).length)}
                  </span>
                </div>
                <div className="search-row">
                  <div className="search-box">
                    <Icon name="search" size={17} />
                    <input
                      type="search"
                      ref={templateSearch}
                      value={searchQuery}
                      placeholder={t.searchTemplates}
                      aria-label={t.searchTemplates}
                      onChange={event => setSearchQuery(event.target.value)}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="search-clear"
                        aria-label={t.clearSearch}
                        onClick={() => {
                          setSearchQuery('')
                          templateSearch.current?.focus()
                        }}
                      >
                        <Icon name="close" size={15} />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    className="blank-form-btn"
                    onClick={() => {
                      setManualWorkspace(true)
                      setActiveTab('form')
                    }}
                  >
                    <Icon name="file" size={17} />
                    {t.startPersonalDirectly}
                  </button>
                </div>
                <div className="category-pills" role="group" aria-label={t.suggestions}>
                  {serviceCategories.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      className="category-pill"
                      aria-pressed={selectedCategory === cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                    >
                      {cat.labels[index]}
                    </button>
                  ))}
                </div>
              </div>

              {filteredServices.length > 0 ? (
                <div className="service-suggestions">
                  {filteredServices.map(([key, option]) => {
                    const catLabel = serviceCategories.find(c => c.id === option.category)?.labels[index]
                    return (
                      <button type="button" key={key} onClick={() => chooseService(key)}>
                        <span className="template-copy">
                          <span className="template-cat">{catLabel}</span>
                          <strong>{option.title[index]}</strong>
                          <span>{option.summary[index]}</span>
                        </span>
                        <Icon name="arrow" />
                      </button>
                    )
                  })}
                </div>
              ) : (
                <p className="empty-templates">{t.noTemplatesMatch}</p>
              )}

              <details className="guide-disclosure example" key="home-samples">
                <summary>{t.example} &amp; {t.piiSamplesLabel}</summary>
                <p className="example-text">“{example}”</p>
                {!draft.trim() && (
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => {
                      if (input.current.value.trim()) return
                      changeDraft(example)
                      input.current.focus()
                    }}
                  >
                    {t.useExample}
                  </button>
                )}
                <div className="pii-samples" aria-label={t.piiSamplesLabel}>
                  <span className="pii-samples-label">{t.piiSamplesLabel}</span>
                  <div className="pii-sample-list">
                    {PII_SAMPLES.map(sample => (
                      <button
                        key={sample.id}
                        type="button"
                        className="pii-sample-btn"
                        aria-pressed={draft === sample.text}
                        onClick={() => {
                          changeDraft(sample.text)
                          input.current?.focus()
                        }}
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>
              </details>
            </section>
          )}

          <input
            type="file"
            accept="application/pdf,.pdf"
            hidden
            ref={file}
            onChange={event => {
              void loadFile(event.target.files[0])
              event.target.value = ''
            }}
          />
        </div>

        {started && (
          <aside className="live-form" aria-labelledby="form-title">
            <header className="form-header">
              <div className="form-header-top">
                <h2 id="form-title">{t.formPreview}</h2>
                <div className="progress-badges">
                  <span className={`progress-pill ${missingFields.length === 0 ? 'is-complete' : ''}`}>
                    {t.progressCore(visibleCoreFilled, visibleCoreKeys.length)}
                  </span>

                </div>
              </div>
              <div
                className="workspace-progress-bar"
                role="progressbar"
                aria-valuenow={visibleCoreFilled}
                aria-valuemin={0}
                aria-valuemax={visibleCoreKeys.length}
              >
                <div
                  className="workspace-progress-fill"
                  style={{ width: `${Math.round(((visibleCoreFilled) / (visibleCoreKeys.length)) * 100)}%` }}
                />
              </div>
            </header>

            <div className="workspace-tabs" role="tablist" aria-label={t.formPreview}>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'form'}
                className="workspace-tab"
                onClick={() => setActiveTab('form')}
              >
                {t.tabForm}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'preview'}
                className="workspace-tab"
                onClick={() => setActiveTab('preview')}
              >
                {t.tabPreview}
              </button>
              {service && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'guide'}
                  className="workspace-tab"
                  onClick={() => setActiveTab('guide')}
                >
                  {t.tabGuide}
                </button>
              )}
            </div>

            <datalist id="indian-states-list">
              {indianStatesAndUTs.map(pair => (
                <option key={pair[0]} value={pair[index]} />
              ))}
            </datalist>

            {activeTab === 'form' && (
              <div className="form-sections">
                <details className="guide-disclosure form-section" open>
                  <summary>
                    <span>{t.sectionCore}</span>
                    <span className="section-count">{visibleCoreFilled}/{visibleCoreKeys.length}</span>
                  </summary>
                  <div className="form-grid-two">
                    {visibleCoreKeys.map(key => renderEditableField(key, { isCore: true }))}
                  </div>
                </details>

                <details className="guide-disclosure optional-profile" key={serviceId || 'profile'} open={!service}>
                  <summary>{t.optionalDetails}</summary>
                  <div className="form-sections">
                    <details className="guide-disclosure form-section" open>
                      <summary>
                        <span>{t.sectionPersonal}</span>
                        <span className="section-count">
                          {personalDetailKeys.filter(k => values[k]?.value?.trim()).length}/{personalDetailKeys.length}
                        </span>
                      </summary>
                      <div className="form-grid-two">
                        {personalDetailKeys.map(key => renderEditableField(key))}
                      </div>
                    </details>

                    <details className="guide-disclosure form-section" open>
                      <summary>
                        <span>{t.sectionIdentity}</span>
                        <span className="section-count">
                          {(aadhaarDigits.length === 12 ? 1 : 0) + identityDetailKeys.filter(k => k !== 'aadhaarMasked' && values[k]?.value?.trim()).length}/{identityDetailKeys.length}
                        </span>
                      </summary>
                      <AadhaarPanel
                        t={t}
                        index={index}
                        aadhaarRaw={aadhaarRaw}
                        onChangeAadhaar={val => applyAadhaarValue(val)}
                        aadhaarCheck={aadhaarCheck}
                        aadhaarName={values.aadhaarName?.value ?? ''}
                        applicantName={values.name?.value ?? ''}
                        onChangeField={updateFormField}
                        aadhaarMobileLinked={values.aadhaarMobileLinked?.value ?? ''}
                        includeFullAadhaar={includeFullAadhaar}
                        onToggleIncludeFullAadhaar={checked => {
                          setPdfUrl('')
                          setIncludeFullAadhaar(checked)
                        }}
                      />
                      <div className="form-grid-two">
                        {['pan', 'rationCard', 'voterId'].map(key => renderEditableField(key))}
                      </div>
                    </details>

                    <details className="guide-disclosure form-section">
                      <summary>
                        <span>{t.sectionAddress}</span>
                        <span className="section-count">
                          {addressDetailKeys.filter(k => values[k]?.value?.trim()).length}/{addressDetailKeys.length}
                        </span>
                      </summary>
                      <div className="form-grid-two">
                        {addressDetailKeys.map(key => renderEditableField(key))}
                      </div>
                    </details>

                    <details className="guide-disclosure form-section">
                      <summary>
                        <span>{t.sectionBank}</span>
                        <span className="section-count">
                          {bankDetailKeys.filter(k => values[k]?.value?.trim()).length}/{bankDetailKeys.length}
                        </span>
                      </summary>
                      <div className="form-grid-two">
                        {bankDetailKeys.map(key => renderEditableField(key))}
                      </div>
                    </details>

                    {schemeOptKeys.length > 0 && (
                      <details className="guide-disclosure form-section">
                        <summary>
                          <span>{t.sectionDocs}</span>
                          <span className="section-count">
                            {schemeOptKeys.filter(k => values[k]?.value?.trim()).length}/{schemeOptKeys.length}
                          </span>
                        </summary>
                        <div className="form-grid-two">
                          {schemeOptKeys.map(key => renderEditableField(key))}
                        </div>
                      </details>
                    )}
                  </div>
                </details>
              </div>
            )}

            {activeTab === 'preview' && (
              <div className="preview-panel">
                <div className="export-options">
                  {aadhaarDigits.length === 12 && (
                    <label className="consent-checkbox">
                      <input
                        type="checkbox"
                        checked={includeFullAadhaar}
                        onChange={event => {
                          setPdfUrl('')
                          setIncludeFullAadhaar(event.target.checked)
                        }}
                      />
                      <span>{t.aadhaarIncludeFull}</span>
                    </label>
                  )}
                  {values.bankAccount?.value?.trim() && (
                    <label className="consent-checkbox">
                      <input
                        type="checkbox"
                        checked={maskBankAccount}
                        onChange={event => {
                          setPdfUrl('')
                          setMaskBankAccount(event.target.checked)
                        }}
                      />
                      <span>{t.bankMaskExport}</span>
                    </label>
                  )}
                </div>

                {readyForPdf && pdfUrl && (
                  <div className="pdf-actions">
                    <a href={pdfUrl} download={`serve-up-${serviceId || 'draft'}.pdf`}>{t.downloadPdf}</a>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        if (printSheet.current) printFilledForm(printSheet.current)
                      }}
                    >
                      {t.printForm}
                    </button>
                    <button
                      className="text-button"
                      type="button"
                      aria-pressed={showPdf}
                      onClick={() => setShowPdf(!showPdf)}
                    >
                      {showPdf ? t.showFields : t.openPdf}
                    </button>
                    <button className="text-button" type="button" onClick={copyDraftSummary}>
                      <Icon name={copiedSummary ? 'check' : 'copy'} size={15} /> {copiedSummary ? t.summaryCopied : t.copySummary}
                    </button>
                  </div>
                )}

                {readyForPdf && showPdf && pdfUrl && (
                  <iframe className="pdf-frame" title={t.formPreview} src={pdfUrl + '#toolbar=0'} />
                )}

                <article
                  ref={printSheet}
                  className="pdf-sheet"
                  hidden={readyForPdf && showPdf && Boolean(pdfUrl)}
                  aria-label={t.formPreview}
                >
                  <div className="sheet-brand">Serve Up</div>
                  <h3>{service?.title[index] ?? t.applicationDraft}</h3>
                  <dl className="live-fields">
                    {previewRows.map(row => (
                      <div key={row.key} className={row.filled ? 'field-filled' : ''} style={row.filled ? detailTheme(row.key) : undefined}>
                        <dt>{row.label}</dt>
                        <dd>{row.value || t.awaitingAnswer}</dd>
                      </div>
                    ))}
                  </dl>
                </article>
                {readyForPdf && service && (
                  <p className="review-source">
                    <a href={service.source} target="_blank" rel="noreferrer">{service.sourceLabel[index]} ↗</a>
                  </p>
                )}
              </div>
            )}

            {activeTab === 'guide' && service && (
              <div className="guide-panel">
                <div className="guide-card">
                  <p className="guide-summary"><strong>{t.share}</strong> {service.details[index]}</p>
                  <p className="field-hint">{t.documentChecklistHint}</p>
                  <ul className="checklist-items">
                    {service.requirements.map((item, idx) => (
                      <li key={item[0]}>
                        <label>
                          <input
                            type="checkbox"
                            checked={Boolean(checkedDocs[idx])}
                            onChange={event => setCheckedDocs(prev => ({ ...prev, [idx]: event.target.checked }))}
                          />
                          <span>{item[index]}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                  <p className="privacy-callout">{t.privateDetails}</p>
                  <a className="official-link" href={service.source} target="_blank" rel="noreferrer">
                    {service.sourceLabel[index]} ↗
                  </a>
                </div>
                <details className="guide-disclosure example" key={serviceId}>
                  <summary>{t.example}</summary>
                  <p className="example-text">“{example}”</p>
                  {!draft.trim() && (
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => {
                        if (input.current.value.trim()) return
                        changeDraft(example)
                        input.current.focus()
                      }}
                    >
                      {t.useExample}
                    </button>
                  )}
                </details>
              </div>
            )}
          </aside>
        )}
      </main>

      <dialog
        ref={dialog}
        aria-labelledby="dialog-title"
        onClose={() => setModal('')}
        onClick={event => {
          if (event.target === dialog.current) dialog.current.close()
        }}
      >
        <section className="dialog-content">
          <div className="dialog-header">
            <h2 id="dialog-title">{modal === 'history' ? t.history : t.reviewImport}</h2>
            <button className="icon-button" aria-label={t.close} onClick={() => dialog.current.close()}>
              <Icon name="close" />
            </button>
          </div>
          {modal === 'history' && (
            <ol className="transcript">
              {history.map((entry, i) => (
                <li key={i}>
                  {entry.text && <span>{t.name}</span>}
                  <p>{entry.text || heading(entry.item)}</p>
                </li>
              ))}
            </ol>
          )}
          {modal === 'import' && imported && (
            <>
              <dl className="document-fields">
                {Object.entries(imported.answers).map(([key, answer]) => (
                  <div key={key}>
                    <dt>{fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key}</dt>
                    <dd>
                      {redact(answer.value)}
                      {values[key] && values[key].value !== answer.value && (
                        <select
                          aria-label={fields[key]?.[index] ?? details[key]?.labels?.[index] ?? key}
                          value={imported.keep[key] ? 'keep' : 'use'}
                          onChange={event => {
                            const keep = event.target.value === 'keep'
                            setImported(record => ({ ...record, keep: { ...record.keep, [key]: keep } }))
                          }}
                        >
                          <option value="use">{t.use}</option>
                          <option value="keep">{t.keep} · {values[key].value}</option>
                        </select>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
              <div className="dialog-actions">
                <button type="button" onClick={acceptImport}>{t.approve}</button>
              </div>
            </>
          )}
        </section>
      </dialog>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<ServeUpExperience />)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => { })
  })
}
