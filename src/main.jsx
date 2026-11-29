import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { VoiceBeam, useMicrophone } from 'voice-glow'
import { VoiceRing } from 'voice-ring'
import { ThinkingOrb } from 'thinking-orbs'
import siteQr from './serve-up-qr.svg?url'
import { applicationFields, captureMessage, fields, nextQuestion, redact } from './conversation'
import { copy } from './copy'
import { details, normalizeDigits, optionalFields } from './application-details'
import { checkAadhaar } from './aadhaar'
import { findService, services } from './services'
import './style.css'

const icons = {
  brand: <><path d="M4 12h2m3-5v10m3-14v18m3-14v10m3-5h2" /></>,
  mic: <><rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6"/></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="2" />,
  send: <path d="M12 19V5m-6 6 6-6 6 6"/>,
  file: <><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9Zm0 0v7h7"/><path d="M8 15h8"/></>,
  history: <><path d="M4 4v5h5M4.5 9a8 8 0 1 1-.1 6"/><path d="M12 8v5l3 2"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  audio: <><path d="m3 9 4 0 5-4v14l-5-4H3z"/><path d="M16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/></>,
}
function Icon({ name }) {
  return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')

function ConversationComposer({ t, speakingGuide, draft, changeDraft, onSend, onMic, listening, onImport, onAudio, canPlay, playback, sendRef, inputRef, importRef, glow, showMic, onEngage }) {
  return <VoiceBeam {...glow} className="voice-beam" theme="light" colorVariant="ocean" borderRadius={27} processingLevel={0.15}>
    <form className="composer" onSubmit={onSend}>
      <div className="composer-input">
      <textarea ref={inputRef} onPointerDown={onEngage} value={draft} onChange={event => changeDraft(event.target.value)}
        aria-label={t.input} aria-describedby={speakingGuide && !draft ? 'speaking-prompt' : undefined} placeholder={speakingGuide ? undefined : t.input} rows="3" onKeyDown={event => {
          if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) event.currentTarget.form.requestSubmit()
        }}/>
      {speakingGuide && !draft && <div className="speaking-prompt" id="speaking-prompt">
        {t.speakingPrompt.map(([lead, blank, end], index) => <span className="speaking-line" style={{ '--prompt-delay': index * 700 + 'ms' }} key={lead}>
          {lead}<span className="speaking-blank">[<span>{blank}</span>]</span>{end}{index < t.speakingPrompt.length - 1 ? (index === 0 ? '.' : ',') : '.'}
        </span>)}
      </div>}
      </div>
      <div className="composer-toolbar">
        <button className="icon-button" type="button" ref={importRef} onClick={onImport} title={t.import} aria-label={t.import}><Icon name="file"/></button>
        {canPlay && <button className="icon-button" type="button" onClick={onAudio} aria-pressed={playback} title={t.audio} aria-label={t.audio}><Icon name="audio"/></button>}
        <span className="spacer"/>
        {showMic && <button className="icon-button mic" type="button" aria-pressed={listening} onClick={onMic} title={listening ? t.stop : t.mic} aria-label={listening ? t.stop : t.mic}><Icon name={listening ? 'stop' : 'mic'}/></button>}
        <button className="icon-button send" type="submit" ref={sendRef} disabled={!draft.trim()} title={t.send} aria-label={t.send}><Icon name="send"/></button>
      </div>
    </form>
  </VoiceBeam>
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
    body { margin: 0; color: #201d24; font-family: system-ui, sans-serif; font-size: 12pt; }
    .sheet-brand { font-weight: 700; }
    h3 { margin: 3mm 0 10mm; font-size: 22pt; }
    dl { margin: 0; }
    dl > div { margin-bottom: 5mm; break-inside: avoid; }
    dt { color: #393541; font-size: 10pt; }
    dd { margin: 2mm 0 0; border: 1px solid #aaa; border-radius: 2mm; padding: 3mm; overflow-wrap: anywhere; }
  `
  page.head.append(style)
  const copy = page.importNode(sheet, true)
  copy.hidden = false
  page.body.append(copy)
  printWindow.addEventListener('afterprint', () => frame.remove(), { once: true })
  printWindow.focus()
  printWindow.print()
}

const digitsValid = (key, value) => !details[key].digits || /^[0-9]{6}$/.test(value)

function AadhaarCheck({ t }) {
  const number = useRef(null)
  const [result, setResult] = useState(null)
  const check = () => {
    setResult(checkAadhaar(number.current.value))
    number.current.value = ''
  }
  return <details className="guide-disclosure extra-form">
    <summary>{t.aadhaarTitle}</summary>
    <p id="aadhaar-help">{t.aadhaarHint}</p>
    <div className="aadhaar-entry">
      <input ref={number} type="password" inputMode="numeric" autoComplete="off" maxLength={24}
        aria-label={t.aadhaarTitle} aria-describedby="aadhaar-help" onChange={() => setResult(null)}
        onKeyDown={event => {
          if (event.key !== 'Enter') return
          event.preventDefault()
          check()
        }}/>
      <button type="button" className="text-button" onClick={check}>{t.aadhaarAction}</button>
    </div>
    {result && <p role="status" className={result.status === 'passed' ? 'aadhaar-pass' : ''}>
      {result.status === 'passed' ? '•••• •••• ' + result.lastFour + ' · ' + t.aadhaarPassed :
        result.status === 'format' ? t.aadhaarFormat : t.aadhaarChecksum}
    </p>}
  </details>
}

function ServeUpExperience() {
  const [language, setLanguage] = useState('en')
  const [draft, setDraft] = useState('')
  const [typing, setTyping] = useState(false)
  const [listening, setListening] = useState(false)
  const [working, setWorking] = useState(false)
  const [response, setResponse] = useState({ kind: 'ready' })
  const [decision, setDecision] = useState(null)
  const [muted, setMuted] = useState(false)
  const [pdfUrl, setPdfUrl] = useState('')
  const [showPdf, setShowPdf] = useState(false)
  const [serviceId, setServiceId] = useState(null)
  const [savedFields, setSavedFields] = useState([])
  const [values, setValues] = useState({})
  const [extraEdits, setExtraEdits] = useState({})
  const [history, setHistory] = useState([])
  const [notice, setNotice] = useState('')
  const [imported, setImported] = useState(null)
  const [modal, setModal] = useState('')
  const [playback, setPlayback] = useState(false)
  const [quiet, setQuiet] = useState(reducedMotion.matches)
  const mic = useMicrophone({ constraints: { echoCancellation: true } })
  const t = copy[language]
  const index = language === 'hi' ? 1 : 0
  const service = services[serviceId]
  const example = service?.example[index] ?? t.objectiveExample
  const savedMessage = savedFields.length ? t.savedDetails(new Intl.ListFormat(language).format(savedFields.map(key => fields[key][index]))) : ''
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

  const started = history.length > 0 || working || response.kind !== 'ready'
  const keys = applicationFields(serviceId)
  const additionalKeys = optionalFields(serviceId)
  const pdfValues = useMemo(() => {
    const result = { ...values }
    for (const key of optionalFields(serviceId)) {
      const draft = extraEdits[key] ?? values[key]?.value
      const option = details[key].options?.find(pair => pair.includes(draft))
      if (draft !== undefined) result[key] = { value: digitsValid(key, draft) ? option?.[index] ?? draft : '' }
    }
    return result
  }, [values, extraEdits, serviceId, index])
  const missingFields = keys.filter(key => !values[key]?.value.trim())
  const readyForPdf = response.kind === 'complete' && missingFields.length === 0 && !working
  const heading = item => {
    if (item.kind === 'clarifying') return item.retry ? t.locationRetry[item.field] : fields[item.field][index + 2]
    if (item.kind === 'complete' && item.identityReminder) return t.complete + ' ' + t.identityReminder
    return t[item.kind]
  }
  const audioKey = item => item.kind === 'clarifying' ? item.field + (item.retry ? '-retry' : '') :
    item.kind === 'complete' && item.identityReminder ? 'complete-identity' : item.kind
  const clipKey = audioKey(response)
  const clips = import.meta.glob('./audio/*.mp3', { eager: true, query: '?url', import: 'default' })
  const clip = clipKey !== 'listening' && clips['./audio/' + language + '-' + clipKey + '.mp3']

  useEffect(() => {
    const update = () => setQuiet(reducedMotion.matches)
    reducedMotion.addEventListener('change', update)
    return () => {
      reducedMotion.removeEventListener('change', update)
      clearTimeout(activity.current)
      recognizer.current?.abort()
      audio.current?.source?.stop()
      audio.current?.context.close().catch(() => {})
    }
  }, [])

  function stopAudio() {
    audioRevision.current += 1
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
    void audio.current.context.resume().catch(() => {})
  }

  function unlockAudio() {
    try { prepareAudio() } catch { /* Voice playback is optional when audio is unavailable. */ }
  }

  async function playAudio(url = clip) {
    if (!url || listening || typing) return
    stopAudio()
    const id = audioRevision.current
    try {
      prepareAudio()
      const { context, analyser } = audio.current
      await context.resume()
      const reply = await fetch(url)
      if (!reply.ok || id !== audioRevision.current) return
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
      if (id === audioRevision.current) setPlayback(false)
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
      input.current.focus()
      return
    }
    stopAudio()
    unlockAudio()
    micPending.current = true
    try {
      const stream = await mic.start()
      if (!stream) throw new Error('Microphone unavailable')
      const recognition = new Recognition()
      recognition.lang = language === 'hi' ? 'hi-IN' : 'en-IN'
      recognition.continuous = false
      let receivedSpeech = false
      recognition.onstart = () => { setListening(true); setNotice('') }
      recognition.onresult = event => {
        const text = Array.from(event.results).slice(event.resultIndex).filter(result => result.isFinal)
          .map(result => result[0].transcript.trim()).filter(Boolean).join(' ')
        if (text) {
          receivedSpeech = true
          const draft = draftValue.current.trimEnd()
          draftValue.current = draft ? draft + ' ' + text : text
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
    if (!item.silent && !muted && draftValue.current.trim() === '') void playAudio(clips['./audio/' + language + '-' + key + '.mp3'])
  }, [decision, listening, typing, working, muted, language])

  useEffect(() => {
    if (chatLog.current) chatLog.current.scrollTop = chatLog.current.scrollHeight
  }, [history, working, listening])

  useEffect(() => {
    if (!readyForPdf) return
    let cancelled = false
    let url
    setPdfUrl('')
    import('./documents').then(async ({ createApplicationPdf }) => {
      const blob = await createApplicationPdf(pdfValues, serviceId, index)
      if (cancelled) return
      url = URL.createObjectURL(blob)
      setPdfUrl(url)
    }).catch(() => {
      if (!cancelled) setNotice(t.exportError)
    })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [readyForPdf, pdfValues, serviceId, index, t.exportError])

  useLayoutEffect(() => {
    const previous = composerPosition.current
    composerPosition.current = null
    const surface = composerSurface.current
    if (!started || quiet || !previous || !surface?.animate) return
    const current = surface.getBoundingClientRect()
    const x = previous.left - current.left
    const y = previous.top - current.top
    const width = current.width ? previous.width / current.width : 1
    if (Math.abs(x) + Math.abs(y) < 2 && Math.abs(width - 1) < 0.01) return
    const motion = surface.animate([
      { transformOrigin: 'top left', transform: `translate(${x}px, ${y}px) scaleX(${width})` },
      { transformOrigin: 'top left', transform: 'none' },
    ], { duration: 300, easing: 'cubic-bezier(.22, 1, .36, 1)' })
    return () => motion.cancel()
  }, [started, quiet])

  function enqueue(task) {
    if (!started && !quiet) composerPosition.current = composerSurface.current?.getBoundingClientRect() ?? null
    const id = ++revision.current
    pending.current += 1
    setWorking(true)
    serial.current = serial.current.then(async () => {
      await new Promise(resolve => setTimeout(resolve, 190))
      const result = await task(current.current)
      const serviceId = result.serviceId ?? current.current.serviceId
      const fallback = nextQuestion(result.values, serviceId)
      const missing = applicationFields(serviceId).filter(key => !result.values[key]?.value.trim())
      const changes = applicationFields(serviceId).filter(key => result.values[key]?.value &&
        result.values[key].value !== current.current.values[key]?.value)
      let question = fallback
      if (fallback !== 'need' && missing.length > 1 && changes.length && id === revision.current) {
        try {
          const reply = await fetch('/api/question', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ missing, focus: fallback, service: serviceId, recent: changes }),
            signal: AbortSignal.timeout(2400),
          })
          const choice = reply.ok && (await reply.json()).question
          if (missing.includes(choice)) question = choice
        } catch {
          // The local coordinator also works with static hosting or offline.
        }
      }
      const retry = Boolean(question && question === current.current.question &&
        Object.hasOwn(t.locationRetry, question))
      const silent = retry && locationRetry.current === question
      locationRetry.current = retry ? question : null
      current.current = { values: result.values, question, serviceId }
      setValues(result.values)
      setServiceId(serviceId)
      if (id !== revision.current) return
      setSavedFields(changes)
      const item = question ? { kind: 'clarifying', field: question, retry, silent } : { kind: 'complete', identityReminder: Boolean(services[serviceId]?.officialIdentity) }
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
    const text = redact(message.trim())
    if (!text) return
    finishMic()
    stopAudio()
    draftValue.current = ''
    setDraft('')
    setTyping(false)
    setNotice('')
    setHistory(log => [...log, { text }])
    enqueue(memory => {
      return captureMessage(message, memory, index)
    })
    input.current.focus({ preventScroll: true })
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
    input.current.focus({ preventScroll: true })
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
        if (!record.keep[key]) merged[key] = { ...answer, value: redact(answer.value).slice(0, 180) }
      }
      setExtraEdits(edits => Object.fromEntries(Object.entries(edits).filter(([key]) => !record.answers[key] || record.keep[key])))
      return { values: merged, imported: true, serviceId: memory.serviceId ?? findService(merged.need?.value ?? '') }
    })
    dialog.current.close()
  }

  const level = playback ? meter.current : typing ? 0.13 : 0
  return <div className="experience" lang={language} onDragOver={event => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault()
  }} onDrop={event => {
    if (!event.dataTransfer.files.length) return
    event.preventDefault()
    void loadFile(event.dataTransfer.files[0])
  }}>
    <header className="topbar">
      <div className="brand"><span className="brand-mark"><Icon name="brand"/></span> Serve Up
        <img className="site-qr" src={siteQr} width="64" height="64" alt={t.qrHome}/>
      </div>
      <div className="utilities">
        {history.length > 0 && <button className="icon-button" aria-label={t.history} title={t.history} onClick={() => openModal('history')}><Icon name="history"/></button>}
        <label className="language"><select aria-label="Language / भाषा" value={language} onChange={event => {
          stopAudio()
          if (recognizer.current) finishMic()
          setLanguage(event.target.value)
          setNotice('')
          document.documentElement.lang = event.target.value
        }}><option value="en">English</option><option value="hi">हिन्दी</option></select><Icon name="chevron"/></label>
      </div>
    </header>

    <main className={started ? 'conversation conversation-active' : 'conversation'}>
      {!started && <div className="prompt"><div className="prompt-panel">
        <h1>{listening ? t.listening : t.ready}</h1>
        <p>{listening ? t.continuing : t.objectiveHint}</p>
        <div className="home-voice">
          <span aria-hidden="true"><VoiceRing size={92} theme="light" paused={quiet} stream={mic.stream}
            state={listening ? 'listening' : playback ? 'speaking' : 'idle'} level={playback ? meter.current : 0}/></span>
          <button className="icon-button mic" type="button" aria-pressed={listening} aria-label={listening ? t.stop : t.mic}
            title={listening ? t.stop : t.mic} onClick={toggleMic}><Icon name={listening ? 'stop' : 'mic'}/></button>
        </div>
      </div></div>}

      {started && <section className="chat-area" aria-label={t.history}>
        <header className="chat-header">
          <h1>{service?.title[index] ?? t.history}</h1>
          <button type="button" className="voice-toggle" aria-pressed={!muted} onClick={() => {
            if (!muted) stopAudio()
            else unlockAudio()
            setMuted(!muted)
          }}><Icon name="audio"/>{muted ? t.voiceOff : t.voiceOn}</button>
        </header>
        <ol className="chat-log" ref={chatLog} role="log" aria-label={t.history}>
          {history.map((entry, i) => <li key={i} className={entry.text ? 'chat-bubble from-user' : 'chat-bubble from-assistant'}>
            <span className="bubble-speaker">{entry.text ? t.name : 'Serve Up'}</span>
            <p>{entry.text || heading(entry.item)}</p>
          </li>)}
          {(working || listening) && <li className="chat-bubble from-assistant chat-status">
            <span aria-hidden="true"><ThinkingOrb state={listening ? 'listening' : 'working'} size={20} paused={quiet}/></span>
            <p>{listening ? t.listening : t.processing}</p>
          </li>}
        </ol>
      </section>}

      <div className="composer-area">
        {(!started || service) && <section className="service-guide" aria-label={service ? service.title[index] : t.suggestions}>
          {service ? <>
            <div className="guide-header">
              <span className="selected-service">{service.title[index]}</span>
              <p><strong>{t.share}</strong> {service.details[index]}</p>
            </div>
            <details className="guide-disclosure" key={serviceId}>
              <summary>{t.requirements}</summary>
              <ul>{service.requirements.map(item => <li key={item[0]}>{item[index]}</li>)}</ul>
              <p>{t.privateDetails}</p>
              <a href={service.source} target="_blank" rel="noreferrer">{service.sourceLabel[index]} ↗</a>
            </details>
          </> : <>
            <h2 className="templates-heading">{t.suggestions}</h2>
            <div className="service-suggestions">
              {Object.entries(services).map(([key, option]) => <button type="button" key={key} onClick={() => chooseService(key)}>
                <span className="template-copy"><strong>{option.title[index]}</strong><span>{option.summary[index]}</span></span>
                <Icon name="arrow"/>
              </button>)}
            </div>
          </>}
          <details className="guide-disclosure example" key={serviceId ?? 'objective'}>
            <summary>{t.example}</summary>
            <p className="example-text">“{example}”</p>
            {!draft.trim() && <button type="button" className="text-button" onClick={() => {
              if (input.current.value.trim()) return
              changeDraft(example)
              input.current.focus()
            }}>{t.useExample}</button>}
          </details>
        </section>}
        <p className="saved-feedback" role="status">{savedMessage && <><span aria-hidden="true">✓</span> {savedMessage}</>}</p>
        <div className="composer-surface" ref={composerSurface}><ConversationComposer t={t} showMic={started} onEngage={() => {
          if (!started && !listening && !muted && !greeted.current) {
            greeted.current = true
            void playAudio(clips['./audio/' + language + '-ready.mp3'])
          }
        }} speakingGuide={!started && !listening} draft={draft} changeDraft={changeDraft} onSend={onSend} onMic={toggleMic} listening={listening}
          onImport={() => file.current.click()} onAudio={() => playback ? stopAudio() : void playAudio()} canPlay={Boolean(clip)} playback={playback} sendRef={send} inputRef={input} importRef={importButton}
          glow={{ stream: mic.stream, level, processing: working && !typing && !listening && !playback && !quiet, paused: quiet, active: response.kind !== 'complete' || typing || listening || playback, idle: 0.24, strength: 0.75 }}/></div>
        <input type="file" accept="application/pdf,.pdf" hidden ref={file} onChange={event => {
          void loadFile(event.target.files[0])
          event.target.value = ''
        }}/>
        <p className="notice" role="status">{notice}</p>
      </div>
      {started && <aside className="live-form" aria-labelledby="form-title">
        <header className="form-header">
          <h2 id="form-title">{t.formPreview}</h2>
          <p role="status">{missingFields.length ? t.remainingFields(missingFields.length) : t.complete}</p>
        </header>
        {readyForPdf && showPdf && pdfUrl && <iframe className="pdf-frame" title={t.formPreview} src={pdfUrl + '#toolbar=0'}/>}
        <article ref={printSheet} className="pdf-sheet" hidden={readyForPdf && showPdf && Boolean(pdfUrl)} aria-label={t.formPreview}>
          <div className="sheet-brand">Serve Up</div>
          <h3>{service?.title[index] ?? t.applicationDraft}</h3>
          <dl className="live-fields">{keys.map(key => <div key={key} className={values[key]?.value.trim() ? 'field-filled' : ''}>
            <dt>{(fields[key]?.[index] ?? details[key]?.labels[index])}</dt>
            <dd>{values[key]?.value.trim() || t.awaitingAnswer}</dd>
          </div>)}
          {additionalKeys.filter(key => pdfValues[key]?.value.trim()).map(key => <div key={key} className="field-filled">
            <dt>{details[key].labels[index]}</dt><dd>{pdfValues[key].value.trim()}</dd>
          </div>)}</dl>
        </article>
        {service && <details className="guide-disclosure extra-form" key={serviceId}>
          <summary>{t.extraDetails}</summary>
          <p>{t.extraDetailsHint}</p>
          <div className="extra-fields">{additionalKeys.map(key => {
            const { labels, digits, options } = details[key]
            const value = extraEdits[key] ?? values[key]?.value ?? ''
            const change = event => {
              const text = event.target.value
              const cleaned = digits ? normalizeDigits(text).replace(/[^0-9]/g, '').slice(0, 6) : redact(text)
              setPdfUrl('')
              setExtraEdits(edits => ({ ...edits, [key]: cleaned }))
            }
            return <label key={key}><span>{labels[index]}</span>
              {options ? <select value={options.find(pair => pair.includes(value))?.[0] ?? ''} onChange={change}>
                <option value="">{t.selectDetail}</option>
                {options.map(pair => <option key={pair[0]} value={pair[0]}>{pair[index]}</option>)}
              </select> : <input type="text" value={value} onChange={change} inputMode={digits ? 'numeric' : undefined} maxLength={digits ? 6 : 70}/>}
            </label>
          })}</div>
        </details>}
        {service?.officialIdentity && <AadhaarCheck key={serviceId} t={t}/>}
        {readyForPdf && pdfUrl && <div className="pdf-actions">
          <a href={pdfUrl} download="serve-up-application.pdf">{t.downloadPdf}</a>
          <button className="text-button" type="button" onClick={() => {
            if (printSheet.current) printFilledForm(printSheet.current)
          }}>{t.printForm}</button>
          <button className="text-button" type="button" aria-pressed={showPdf} onClick={() => setShowPdf(!showPdf)}>{showPdf ? t.showFields : t.openPdf}</button>
        </div>}
        {readyForPdf && service && <p className="review-source"><a href={service.source} target="_blank" rel="noreferrer">{service.sourceLabel[index]} ↗</a></p>}
      </aside>}
    </main>

    <dialog ref={dialog} aria-labelledby="dialog-title" onClose={() => setModal('')} onClick={event => {
      if (event.target === dialog.current) dialog.current.close()
    }}>
      <section className="dialog-content">
        <div className="dialog-header"><h2 id="dialog-title">{modal === 'history' ? t.history : t.reviewImport}</h2>
          <button className="icon-button" aria-label={t.close} onClick={() => dialog.current.close()}><Icon name="close"/></button></div>
        {modal === 'history' && <ol className="transcript">{history.map((entry, i) => <li key={i}>
          {entry.text && <span>{t.name}</span>}<p>{entry.text || heading(entry.item)}</p>
        </li>)}</ol>}
        {modal === 'import' && imported && <>
          <dl className="document-fields">{Object.entries(imported.answers).map(([key, answer]) => <div key={key}>
            <dt>{(fields[key]?.[index] ?? details[key]?.labels[index])}</dt><dd>{redact(answer.value)}
              {values[key] && values[key].value !== answer.value && <select aria-label={(fields[key]?.[index] ?? details[key]?.labels[index])} value={imported.keep[key] ? 'keep' : 'use'} onChange={event => {
                const keep = event.target.value === 'keep'
                setImported(record => ({ ...record, keep: { ...record.keep, [key]: keep } }))
              }}><option value="use">{t.use}</option><option value="keep">{t.keep} · {values[key].value}</option></select>}
            </dd>
          </div>)}</dl>
          <div className="dialog-actions"><button onClick={acceptImport}>{t.approve}</button></div>
        </>}
      </section>
    </dialog>
  </div>
}

createRoot(document.getElementById('root')).render(<ServeUpExperience/>)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {})
  })
}
