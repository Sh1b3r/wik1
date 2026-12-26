import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    PREEXISTING_INTERCEPTS,
    createIncomingResponseWavBlob,
    createMorseWavBlob,
    getPreferredAudioLang,
    loadInterceptRecordings,
    saveInterceptRecording,
    setPreferredAudioLang,
} from '../utils/voiceArchive.js'
import { applyLiveShortwaveFilter } from '../utils/radioFilter.js'
import { uploadSharedIntercept } from '../utils/sharedIntercepts.js'
import {
    playCwBeep,
    unlockRadioAudio,
} from '../utils/radioSynth.js'
import {
    SECTOR_KEYS,
    getCollectedSectorKeys,
    getObserverProfile,
    isFinaleUnlocked,
    tryOmegaOverride,
} from '../data/argNetwork.js'

const FREQUENCY_LABEL = '0000.00 kHz'
const MAX_RECORD_MS = 15000

const RESPONSE_LINES_BY_LANG = {
    uk: [
        { delay: 300, text: '[00:01] Сигнал прийнято. Вхідне підключення на частоті 0000.00 kHz…' },
        { delay: 2200, text: '[00:03] «Алло… ти мене чуєш? Якщо ти дійшов сюди — значить, архів знову когось дочекався.»' },
        { delay: 6200, text: '[00:07] «Я не знаю, хто це створив. Тут немає жодного автора — тут лишаються тільки голоси тих, хто раніше виходив на цю хвилю.»' },
        { delay: 11200, text: '[00:12] «Твій запис уже в "Перехоплених". Послухай інших… і зрозумієш, чому він відповідає чужими голосами.»' },
    ],
    ru: [
        { delay: 300, text: '[00:01] Сигнал принят. Входящее подключение на частоте 0000.00 kHz…' },
        { delay: 2200, text: '[00:03] «Алло… ты меня слышишь? Если ты дошёл сюда — значит, архив снова кого-то дождался.»' },
        { delay: 6200, text: '[00:07] «Я не знаю, кто это создал. Здесь нет ни одного автора — только голоса тех, кто раньше выходил на эту волну.»' },
        { delay: 11200, text: '[00:12] «Твоя запись уже в "Перехваченных". Послушай остальных… и поймёшь, почему он отвечает чужими голосами.»' },
    ],
    en: [
        { delay: 300, text: '[00:01] Signal received. Incoming connection on 0000.00 kHz…' },
        { delay: 2200, text: '[00:03] “Hello… can you hear me? If you made it this far, the archive has finally caught someone again.”' },
        { delay: 6200, text: '[00:07] “I don’t know who created this. There is no author here — only the voices of everyone who tuned to this frequency before you.”' },
        { delay: 11200, text: '[00:12] “Your recording is already in the intercepts. Listen to the others… and you’ll understand why it answers in borrowed voices.”' },
    ],
}

function pickBestAudioMime() {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return ''
    const candidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
    ]
    for (const mime of candidates) {
        try {
            if (MediaRecorder.isTypeSupported(mime)) return mime
        } catch { /* ignore */ }
    }
    return ''
}

export default function FrequencyFinalePage() {
    const profile = getObserverProfile()
    const [status, setStatus] = useState('idle') // idle | recording | connected
    const [elapsedSec, setElapsedSec] = useState(0)
    const [micError, setMicError] = useState('')
    const [callText, setCallText] = useState('')
    const [connectedAlert, setConnectedAlert] = useState(false)
    const [logLines, setLogLines] = useState([])
    const [responsePlaying, setResponsePlaying] = useState(false)
    const [interceptCount, setInterceptCount] = useState(PREEXISTING_INTERCEPTS.length)
    const [lastSavedMode, setLastSavedMode] = useState(null)
    const [audioLang, setAudioLang] = useState(() => getPreferredAudioLang())
    const [responseWavUrl, setResponseWavUrl] = useState(() => {
        const initLang = getPreferredAudioLang()
        return `${import.meta.env.BASE_URL}audio/response-0000-${initLang}.mp3`
    })
    const [lastSavedAudioUrl, setLastSavedAudioUrl] = useState('')
    const [lastSavedTranscript, setLastSavedTranscript] = useState('')
    const [micLevel, setMicLevel] = useState(0)
    const [liveTranscript, setLiveTranscript] = useState('')
    const [finaleOpen, setFinaleOpen] = useState(() => isFinaleUnlocked())
    const [overrideInput, setOverrideInput] = useState('')
    const [overrideErr, setOverrideErr] = useState(false)
    const fallbackBlobUrlRef = useRef('')

    const responseAudioRef = useRef(null)
    const canvasRef = useRef(null)
    const rafRef = useRef(null)
    const recorderRef = useRef(null)
    const stoppingRef = useRef(false)
    const streamRef = useRef(null)
    const chunksRef = useRef([])
    const recordStartRef = useRef(0)
    const tickTimerRef = useRef(null)
    const autoStopTimerRef = useRef(null)
    const micAudioCtxRef = useRef(null)
    const analyserRef = useRef(null)
    const recognitionRef = useRef(null)
    const liveTranscriptRef = useRef('')
    const speechStopRef = useRef(null)
    const lineTimersRef = useRef([])
    const keyDownAtRef = useRef(0)

    useEffect(() => {
        document.title = '0000.00 kHz — USB RX/TX'
        loadInterceptRecordings().then((list) => {
            setInterceptCount(PREEXISTING_INTERCEPTS.length + list.length)
        })
        return () => {
            if (fallbackBlobUrlRef.current) {
                try { URL.revokeObjectURL(fallbackBlobUrlRef.current) } catch { /* ignore */ }
            }
        }
    }, [])

    useEffect(() => {
        return () => {
            if (lastSavedAudioUrl) {
                try { URL.revokeObjectURL(lastSavedAudioUrl) } catch { /* ignore */ }
            }
        }
    }, [lastSavedAudioUrl])

    const stopLineTimers = () => {
        lineTimersRef.current.forEach((t) => clearTimeout(t))
        lineTimersRef.current = []
    }

    const stopMicResources = () => {
        if (tickTimerRef.current) {
            clearInterval(tickTimerRef.current)
            tickTimerRef.current = null
        }
        if (autoStopTimerRef.current) {
            clearTimeout(autoStopTimerRef.current)
            autoStopTimerRef.current = null
        }
        if (recognitionRef.current) {
            const oldRec = recognitionRef.current
            recognitionRef.current = null
            try { oldRec.stop() } catch { /* ignore */ }
        }
        setMicLevel(0)
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((tr) => {
                try { tr.stop() } catch { /* ignore */ }
            })
            streamRef.current = null
        }
        if (micAudioCtxRef.current) {
            const old = micAudioCtxRef.current
            micAudioCtxRef.current = null
            analyserRef.current = null
            try { old.close() } catch { /* ignore */ }
        }
    }

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx2d = canvas.getContext('2d')
        if (!ctx2d) return

        let phase = 0
        const dataBuf = new Uint8Array(128)

        const draw = () => {
            rafRef.current = requestAnimationFrame(draw)
            const w = canvas.width
            const h = canvas.height
            ctx2d.fillStyle = '#060c07'
            ctx2d.fillRect(0, 0, w, h)

            ctx2d.strokeStyle = '#152e18'
            ctx2d.lineWidth = 1
            ctx2d.beginPath()
            ctx2d.moveTo(0, h / 2)
            ctx2d.lineTo(w, h / 2)
            ctx2d.stroke()

            if (analyserRef.current && status === 'recording') {
                analyserRef.current.getByteTimeDomainData(dataBuf)
                ctx2d.strokeStyle = '#ff6b57'
                ctx2d.lineWidth = 2
                ctx2d.beginPath()
                const step = w / dataBuf.length
                for (let i = 0; i < dataBuf.length; i++) {
                    const y = (dataBuf[i] / 128) * (h / 2)
                    if (i === 0) ctx2d.moveTo(0, y)
                    else ctx2d.lineTo(i * step, y)
                }
                ctx2d.stroke()
                return
            }

            phase += status === 'connected' ? 0.14 : 0.045
            ctx2d.strokeStyle = status === 'connected' ? '#58ff82' : '#2f8a46'
            ctx2d.lineWidth = status === 'connected' ? 2 : 1.5
            ctx2d.beginPath()
            for (let x = 0; x < w; x += 2) {
                const amp = status === 'connected' ? 24 : 7
                const noise = (Math.random() - 0.5) * (status === 'connected' ? 14 : 5)
                const wave = Math.sin(x * 0.035 + phase) * amp * Math.sin(x * 0.008 + phase * 0.35)
                const y = h / 2 + wave + noise
                if (x === 0) ctx2d.moveTo(x, y)
                else ctx2d.lineTo(x, y)
            }
            ctx2d.stroke()
        }

        draw()
        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current)
        }
    }, [status, finaleOpen])

    useEffect(() => {
        return () => {
            stopLineTimers()
            stopMicResources()
            if (speechStopRef.current) {
                speechStopRef.current()
                speechStopRef.current = null
            }
        }
    }, [])

    const playResponseNow = () => {
        setResponsePlaying(true)

        const el = responseAudioRef.current
        if (el) {
            try {
                el.currentTime = 0
                el.volume = 0.92
                const p = el.play()
                if (p && typeof p.catch === 'function') p.catch(() => {})
            } catch { /* ignore */ }
        }
    }

    const handleResponseAudioError = () => {
        if (fallbackBlobUrlRef.current) return
        try {
            const blob = createIncomingResponseWavBlob()
            const url = URL.createObjectURL(blob)
            fallbackBlobUrlRef.current = url
            setResponseWavUrl(url)
        } catch { /* ignore */ }
    }

    const switchAudioLang = (nextLang) => {
        if (nextLang === audioLang) return
        setAudioLang(nextLang)
        setPreferredAudioLang(nextLang)
        fallbackBlobUrlRef.current = ''
        const nextUrl = `${import.meta.env.BASE_URL}audio/response-0000-${nextLang}.mp3`
        setResponseWavUrl(nextUrl)
        setResponsePlaying(false)
        const el = responseAudioRef.current
        if (el) {
            try {
                el.pause()
                el.currentTime = 0
                el.src = nextUrl
                el.load()
            } catch { /* ignore */ }
        }
        if (connectedAlert) {
            stopLineTimers()
            setLogLines(RESPONSE_LINES_BY_LANG[nextLang].map((l) => l.text))
        }
    }

    const handleOverrideSubmit = (e) => {
        e.preventDefault()
        if (tryOmegaOverride(overrideInput)) {
            setOverrideErr(false)
            setOverrideInput('')
            setFinaleOpen(true)
        } else {
            setOverrideErr(true)
        }
    }

    const triggerIncomingResponse = (modeLabel) => {
        stopLineTimers()
        setStatus('connected')
        setConnectedAlert(true)
        setLastSavedMode(modeLabel)
        setLogLines([])

        RESPONSE_LINES_BY_LANG[audioLang].forEach(({ delay, text }) => {
            const t = setTimeout(() => {
                setLogLines((prev) => [...prev, text])
            }, delay)
            lineTimersRef.current.push(t)
        })

        // Запускаємо звук відразу (виконується у поточному кліку для telegraph/replay)
        setTimeout(() => {
            playResponseNow()
        }, 0)
    }

    const handleReplayResponse = () => {
        unlockRadioAudio()
        if (!connectedAlert) {
            triggerIncomingResponse(lastSavedMode || 'telegraph')
            return
        }
        playResponseNow()
    }

    const handleSilence = () => {
        if (speechStopRef.current) {
            speechStopRef.current()
            speechStopRef.current = null
        }
        const el = responseAudioRef.current
        if (el) {
            try { el.pause() } catch { /* ignore */ }
        }
        setResponsePlaying(false)
    }

    const handleStopRecording = () => {
        if (stoppingRef.current) return
        stoppingRef.current = true
        unlockRadioAudio()
        if (tickTimerRef.current) {
            clearInterval(tickTimerRef.current)
            tickTimerRef.current = null
        }
        if (autoStopTimerRef.current) {
            clearTimeout(autoStopTimerRef.current)
            autoStopTimerRef.current = null
        }
        const rec = recorderRef.current
        if (rec && rec.state !== 'inactive') {
            try { rec.stop() } catch { /* ignore */ }
        }
    }

    const formatMicError = (err) => {
        const name = err?.name || ''
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
            return 'Доступ до мікрофона заборонено браузером — натисніть іконку замка/мікрофона біля адресного рядка, дозвольте мікрофон і натисніть «Записати голос» ще раз.'
        }
        if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
            return 'Мікрофон не знайдено — перевірте підключення мікрофона в Windows.'
        }
        if (name === 'NotReadableError' || name === 'AbortError') {
            return 'Мікрофон зайнятий іншою програмою — закрийте її та спробуйте знову.'
        }
        return `Не вдалося відкрити мікрофон (${name || 'error'}).`
    }

    const handleStartRecording = async () => {
        unlockRadioAudio()
        setMicError('')
        if (status === 'recording') {
            handleStopRecording()
            return
        }

        if (
            typeof navigator === 'undefined' ||
            !navigator.mediaDevices?.getUserMedia ||
            typeof MediaRecorder === 'undefined'
        ) {
            setMicError('Мікрофон недоступний у цьому браузері — перевірте дозволи або використайте телеграф нижче.')
            return
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                },
            })
            streamRef.current = stream
            chunksRef.current = []
            liveTranscriptRef.current = ''
            setLiveTranscript('')

            let levelDataBuf = null
            try {
                const AudioCtx = window.AudioContext || window.webkitAudioContext
                if (AudioCtx) {
                    const aCtx = new AudioCtx()
                    const src = aCtx.createMediaStreamSource(stream)
                    const analyser = aCtx.createAnalyser()
                    analyser.fftSize = 256
                    src.connect(analyser)
                    micAudioCtxRef.current = aCtx
                    analyserRef.current = analyser
                    levelDataBuf = new Uint8Array(analyser.frequencyBinCount)
                }
            } catch { /* ignore visualizer errors */ }

            // Живе розпізнавання мови (прогресивне покращення)
            try {
                const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
                if (SpeechRec) {
                    const sr = new SpeechRec()
                    sr.lang = audioLang === 'en' ? 'en-US' : audioLang === 'ru' ? 'ru-RU' : 'uk-UA'
                    sr.interimResults = true
                    sr.continuous = true
                    sr.onresult = (ev) => {
                        let txt = ''
                        for (let i = 0; i < ev.results.length; i++) {
                            txt += `${ev.results[i][0]?.transcript || ''} `
                        }
                        const cleaned = txt.replace(/\s+/g, ' ').trim()
                        liveTranscriptRef.current = cleaned
                        setLiveTranscript(cleaned)
                    }
                    sr.onerror = () => {}
                    recognitionRef.current = sr
                    sr.start()
                }
            } catch { /* ignore speech recognition errors */ }

            const mimeType = pickBestAudioMime()
            const recorder = mimeType
                ? new MediaRecorder(stream, { mimeType })
                : new MediaRecorder(stream)

            recorder.ondataavailable = (ev) => {
                if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data)
            }

            recorder.onstop = async () => {
                if (!recorderRef.current) return
                const durSec = Math.max(0.5, (Date.now() - recordStartRef.current) / 1000)
                const finalMime = recorder.mimeType || mimeType || 'audio/webm'
                const capturedChunks = [...chunksRef.current]
                const spokenText = liveTranscriptRef.current.trim() || callText.trim() || 'Живий голосовий запис'
                recorderRef.current = null
                stoppingRef.current = false
                chunksRef.current = []
                stopMicResources()
                setElapsedSec(0)

                if (capturedChunks.length === 0) {
                    setStatus('idle')
                    setMicError('Запис вийшов порожнім — утримуйте запис щонайменше 1 секунду і скажіть щось у мікрофон.')
                    return
                }

                const rawBlob = new Blob(capturedChunks, { type: finalMime })
                if (rawBlob.size < 256) {
                    setStatus('idle')
                    setMicError('Запис вийшов порожнім — утримуйте запис щонайменше 1 секунду і скажіть щось у мікрофон.')
                    return
                }

                // Проганяємо живий голос через короткохвильовий SSB-фільтр прямо в браузері
                const filteredBlob = await applyLiveShortwaveFilter(rawBlob)
                const savedMime = filteredBlob.type || finalMime

                try {
                    setLastSavedAudioUrl(URL.createObjectURL(filteredBlob))
                } catch { /* ignore */ }
                setLastSavedTranscript(spokenText)

                // Сразу показываем ответ и запускаем воспроизведение
                triggerIncomingResponse('voice')

                saveInterceptRecording({
                    blob: filteredBlob,
                    durationSec: durSec,
                    mode: 'voice',
                    callText: spokenText,
                    frequency: FREQUENCY_LABEL,
                    sessionId: profile.id,
                    mimeType: savedMime,
                })
                    .then(() => loadInterceptRecordings())
                    .then((updated) => {
                        setInterceptCount(PREEXISTING_INTERCEPTS.length + updated.length)
                    })
                    .catch(() => {})

                // Фоново відправляємо у спільний ефір (Supabase), якщо налаштовано
                uploadSharedIntercept({
                    blob: filteredBlob,
                    durationSec: durSec,
                    mode: 'voice',
                    callText: spokenText,
                    frequency: FREQUENCY_LABEL,
                    sessionId: profile.id,
                    lang: audioLang,
                }).catch(() => {})
            }

            recorderRef.current = recorder
            stoppingRef.current = false
            recordStartRef.current = Date.now()
            setElapsedSec(0)
            setStatus('recording')
            recorder.start(250)

            tickTimerRef.current = setInterval(() => {
                setElapsedSec((Date.now() - recordStartRef.current) / 1000)
                if (analyserRef.current && levelDataBuf) {
                    analyserRef.current.getByteTimeDomainData(levelDataBuf)
                    let sumSq = 0
                    for (let i = 0; i < levelDataBuf.length; i++) {
                        const v = (levelDataBuf[i] - 128) / 128
                        sumSq += v * v
                    }
                    const rms = Math.sqrt(sumSq / levelDataBuf.length)
                    setMicLevel(Math.min(100, Math.round(rms * 360)))
                }
            }, 100)
            autoStopTimerRef.current = setTimeout(() => {
                handleStopRecording()
            }, MAX_RECORD_MS)
        } catch (err) {
            stopMicResources()
            setStatus('idle')
            setMicError(formatMicError(err))
        }
    }

    const handleTelegraphTransmit = (e) => {
        if (e) e.preventDefault()
        unlockRadioAudio()
        const msg = callText.trim()
        playCwBeep(680, 95)

        triggerIncomingResponse(msg ? 'telegraph' : 'ping')

        // Зберігаємо CW-запис лише якщо користувач справді ввів текст або натискав ключ CW
        if (!msg) return

        const wavBlob = createMorseWavBlob(msg)
        const approxDur = Math.max(1.8, Math.min(7.5, wavBlob.size / 16000))
        try {
            setLastSavedAudioUrl(URL.createObjectURL(wavBlob))
        } catch { /* ignore */ }
        setLastSavedTranscript(msg)

        saveInterceptRecording({
            blob: wavBlob,
            durationSec: approxDur,
            mode: 'telegraph',
            callText: msg,
            frequency: FREQUENCY_LABEL,
            sessionId: profile.id,
            mimeType: 'audio/wav',
        })
            .then(() => loadInterceptRecordings())
            .then((updated) => {
                setInterceptCount(PREEXISTING_INTERCEPTS.length + updated.length)
            })
            .catch(() => {})
    }

    const handleCwDown = () => {
        unlockRadioAudio()
        keyDownAtRef.current = Date.now()
        playCwBeep(720, 90)
    }

    const handleCwUp = () => {
        if (!keyDownAtRef.current) return
        const held = Date.now() - keyDownAtRef.current
        keyDownAtRef.current = 0
        const sym = held >= 180 ? '-' : '.'
        setCallText((prev) => `${prev}${sym}`)
    }

    const statusLabel = status === 'recording'
        ? `● ЗАПИС ЕФІРУ (${elapsedSec.toFixed(1)}s)`
        : status === 'connected'
            ? "● З'ЄДНАННЯ ВСТАНОВЛЕНО"
            : '○ ОЧІКУВАННЯ СИГНАЛУ'

    if (!finaleOpen) {
        const collectedCount = getCollectedSectorKeys().length
        return (
            <main className="mw-content-container">
                <div className="content frequency-terminal">
                    <div className="frequency-header-row">
                        <div>
                            <h1 className="frequency-title">{FREQUENCY_LABEL} — НЕМАЄ НЕСУЧОЇ</h1>
                            <div className="frequency-sub">USB · RX / TX · ЗАБЛОКОВАНО ({collectedCount} / {SECTOR_KEYS.length})</div>
                        </div>
                        <span className="frequency-status-lamp status-idle">○ НЕМАЄ СИГНАЛУ</span>
                    </div>
                    <div className="frequency-locked-box">
                        <p style={{ marginTop: 0 }}>
                            Частота <code>0000.00 kHz</code> не відповідає, доки не зібрано всі{' '}
                            <strong>{SECTOR_KEYS.length} ключів секторів</strong> (зараз:{' '}
                            <strong>{collectedCount} / {SECTOR_KEYS.length}</strong>).
                        </p>
                        <p>
                            Відкрийте карту розслідування у{' '}
                            <Link to="/terminal">Дешифраторі → [ II · Сектори ]</Link>, щоб побачити, які записи ведуть до ключів.
                        </p>
                        <form className="decryptor-inline-form" onSubmit={handleOverrideSubmit}>
                            <input
                                type="text"
                                className="retro-input decryptor-input"
                                placeholder="Або введіть код доступу…"
                                value={overrideInput}
                                onChange={(e) => {
                                    setOverrideInput(e.target.value)
                                    if (overrideErr) setOverrideErr(false)
                                }}
                                autoComplete="off"
                            />
                            <button type="submit" className="retro-btn">[ Підключитися ↵ ]</button>
                            {overrideErr && <span className="decryptor-error-quiet">Немає несучої</span>}
                        </form>
                    </div>
                    <div className="frequency-nav-back">
                        <Link to="/terminal">Дешифратор</Link>
                        {' · '}
                        <Link to="/sec-00">/sec-00/</Link>
                        {' · '}
                        <Link to="/">Головна</Link>
                    </div>
                </div>
            </main>
        )
    }

    return (
        <main className="mw-content-container">
            <div className="content frequency-terminal">
                <div className="frequency-header-row">
                    <div>
                        <h1 className="frequency-title">{FREQUENCY_LABEL}</h1>
                        <div className="frequency-sub">USB · RX / TX · {profile.id}</div>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
                        <button
                            type="button"
                            className={audioLang === 'uk' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('uk')}
                        >
                            [ UA ]
                        </button>
                        <button
                            type="button"
                            className={audioLang === 'ru' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('ru')}
                        >
                            [ RU ]
                        </button>
                        <button
                            type="button"
                            className={audioLang === 'en' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('en')}
                        >
                            [ EN ]
                        </button>
                        <span className={`frequency-status-lamp status-${status}`}>
                            {statusLabel}
                        </span>
                    </div>
                </div>

                <canvas
                    ref={canvasRef}
                    width={760}
                    height={130}
                    className="frequency-oscilloscope"
                    aria-label="Осцилограф частоти 0000.00 kHz"
                />

                {/* Реальний HTML5 MP3-плеєр відповіді (UA / RU / EN нейроголоси) */}
                <div
                    className="frequency-alert-banner"
                    role="alert"
                    style={{ display: connectedAlert ? 'block' : 'none' }}
                >
                    <div>
                        {audioLang === 'en'
                            ? 'Someone connected to the frequency. Turn on sound.'
                            : audioLang === 'uk'
                                ? 'Хтось підключився до частоти. Увімкніть звук.'
                                : 'Кто-то подключился к частоте. Включите звук.'}
                    </div>
                    <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <button type="button" className="retro-btn" onClick={handleReplayResponse}>
                            {audioLang === 'en'
                                ? '[ 🔊 Turn on sound ]'
                                : audioLang === 'uk'
                                    ? '[ 🔊 Увімкнути звук ]'
                                    : '[ 🔊 Включить звук ]'}
                        </button>
                        {responsePlaying && (
                            <button type="button" className="retro-btn" onClick={handleSilence}>
                                {audioLang === 'en'
                                    ? '[ ■ Mute ]'
                                    : audioLang === 'uk'
                                        ? '[ ■ Вимкнути звук ]'
                                        : '[ ■ Выключить звук ]'}
                            </button>
                        )}
                        <button
                            type="button"
                            className={audioLang === 'uk' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('uk')}
                        >
                            [ UA ]
                        </button>
                        <button
                            type="button"
                            className={audioLang === 'ru' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('ru')}
                        >
                            [ RU ]
                        </button>
                        <button
                            type="button"
                            className={audioLang === 'en' ? 'retro-btn active' : 'retro-btn'}
                            onClick={() => switchAudioLang('en')}
                        >
                            [ EN ]
                        </button>
                    </div>
                    <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'center' }}>
                        <audio
                            key={audioLang}
                            ref={responseAudioRef}
                            controls
                            preload="auto"
                            src={responseWavUrl || undefined}
                            className="intercept-audio"
                            onPlay={() => setResponsePlaying(true)}
                            onEnded={() => setResponsePlaying(false)}
                            onError={handleResponseAudioError}
                        />
                    </div>
                </div>

                <fieldset className="sec00-fieldset frequency-panel">
                    <legend className="sec00-legend">TX // Передача виклику</legend>

                    <div className="frequency-sub">
                        {status === 'recording'
                            ? 'Йде запис із мікрофона… Натисніть «Передати в ефір», щоб завершити й надіслати.'
                            : 'Натисніть «Записати голос» або введіть сигнал нижче й натисніть «Передати сигнал».'}
                    </div>

                    <div className="frequency-controls-row">
                        <button
                            type="button"
                            className={status === 'recording' ? 'retro-btn frequency-rec-active' : 'retro-btn'}
                            onClick={handleStartRecording}
                        >
                            {status === 'recording' ? '[ ■ ПЕРЕДАТИ В ЕФІР ]' : '[ ● ЗАПИСАТИ ГОЛОС ]'}
                        </button>
                        {status === 'recording' && (
                            <span className="mic-level-row" aria-label={`Рівень мікрофона ${micLevel}%`}>
                                MIC:{' '}
                                <span className="mic-level-bar">
                                    {'▮'.repeat(Math.round(micLevel / 12.5))}
                                    {'▯'.repeat(Math.max(0, 8 - Math.round(micLevel / 12.5)))}
                                </span>{' '}
                                {elapsedSec.toFixed(1)}s
                            </span>
                        )}
                    </div>

                    {status === 'recording' && liveTranscript && (
                        <div className="mic-live-transcript" aria-live="polite">
                            «{liveTranscript}»
                        </div>
                    )}

                    {micError && (
                        <div className="frequency-mic-fallback" role="status">
                            {micError}
                        </div>
                    )}

                    <form className="frequency-cw-row" onSubmit={handleTelegraphTransmit}>
                        <input
                            type="text"
                            className="retro-input frequency-input"
                            placeholder="SOS / виклик на допомогу..."
                            value={callText}
                            onChange={(e) => setCallText(e.target.value)}
                            autoComplete="off"
                        />
                        <button
                            type="button"
                            className="retro-btn frequency-cw-key"
                            onMouseDown={handleCwDown}
                            onMouseUp={handleCwUp}
                            onMouseLeave={() => { keyDownAtRef.current = 0 }}
                            onTouchStart={(e) => { e.preventDefault(); handleCwDown() }}
                            onTouchEnd={(e) => { e.preventDefault(); handleCwUp() }}
                        >
                            [ · — КЛЮЧ CW ]
                        </button>
                        <button type="submit" className="retro-btn">
                            [ ⌁ ПЕРЕДАТИ СИГНАЛ ]
                        </button>
                    </form>
                </fieldset>

                {logLines.length > 0 && (
                    <pre className="frequency-log" aria-live="polite">
                        {logLines.join('\n')}
                    </pre>
                )}

                {lastSavedAudioUrl && (
                    <div className="intercept-card user-capture">
                        <div className="intercept-meta-row">
                            <strong>
                                {lastSavedMode === 'voice'
                                    ? 'Твій живий голос (крізь ефір 0000.00 kHz) збережено в «Перехоплених записах»'
                                    : 'Твоя телеграма збережена'}
                            </strong>
                            <span>{FREQUENCY_LABEL}</span>
                            <span>{lastSavedMode === 'voice' ? 'LIVE VOICE' : 'CW'}</span>
                        </div>
                        {lastSavedTranscript && (
                            <p className="intercept-transcript">«{lastSavedTranscript}»</p>
                        )}
                        <audio controls preload="metadata" src={lastSavedAudioUrl} className="intercept-audio" />
                    </div>
                )}

                <div className="frequency-links-row">
                    <Link to="/article/entry-intercepts" className="frequency-intercepts-link">
                        → Запис № 4625.RX: Перехоплені записи ({interceptCount})
                    </Link>
                    <div className="frequency-nav-back">
                        <Link to="/sec-00">/sec-00/</Link>
                        {' · '}
                        <Link to="/">Головна</Link>
                    </div>
                </div>
            </div>
        </main>
    )
}
