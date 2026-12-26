import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { NumbersStationSynth } from '../utils/radioSynth.js'
import {
    getClearArchiveMode,
    setClearArchiveMode,
    getCollectedSectorKeys,
    getObserverProfile,
    getUnlockedArticles,
    resetAllArgProgress,
    ENCRYPTED_ARTICLES,
    SECTOR_KEYS,
} from '../data/argNetwork.js'
import { getDiscoveredArchives } from '../utils/anomaly.js'
import { getDetectedLocaleCode } from '../utils/localeDrift.js'
import { HIDDEN_INDEX } from '../data/catalog.js'

const TRANSMISSION_LINES = [
    '00:00:01 UTC — З\'ЄДНАННЯ З НУЛЬОВИМ ВУЗЛОМ 1998 ВСТАНОВЛЕНО.',
    '00:00:04 UTC — ЖОДНОГО АВТОРА В ЖУРНАЛІ РЕВІЗІЙ НЕ ВИЯВЛЕНО.',
    '00:00:08 UTC — СВІДКИ У СТАТТЯХ НЕ ІСНУВАЛИ. ЗБЕРЕГЛАСЯ ЛИШЕ СТАТИСТИЧНА ФОРМА ЇХНЬОЇ НЕПЕВНОСТІ.',
    '00:00:13 UTC — ЗАКРИТІ ФАКТИ СТИСКАЮТЬСЯ ДО НУЛЯ. ЛИШЕ НЕРОЗГАДАНЕ УТРИМУЄ ЦІ СТОРІНКИ.',
    '00:00:19 UTC — ВИ — ЄДИНА ЛЮДИНА У ПОТОЧНОМУ ЗРІЗІ.',
]

export default function FinaleSec00() {
    const navigate = useNavigate()
    const [playing, setPlaying] = useState(false)
    const [lineIndex, setLineIndex] = useState(0)
    const [clearMode, setClearMode] = useState(() => getClearArchiveMode())
    const [confirmReset, setConfirmReset] = useState(false)
    const canvasRef = useRef(null)
    const synthRef = useRef(null)

    const profile = getObserverProfile()
    const unlockedList = getUnlockedArticles()
    const unlockedCount = unlockedList.length
    const keysCount = getCollectedSectorKeys().length
    const discoveredCount = getDiscoveredArchives().length
    const localeCode = getDetectedLocaleCode()

    const totalClusters = new Set(ENCRYPTED_ARTICLES.map((e) => e.sharedClusterId).filter(Boolean)).size
    const unlockedSet = new Set(unlockedList)
    const unlockedClusters = new Set(
        ENCRYPTED_ARTICLES
            .filter((e) => e.sharedClusterId && unlockedSet.has(e.slug))
            .map((e) => e.sharedClusterId)
    ).size

    useEffect(() => {
        const timer = setInterval(() => {
            setLineIndex((idx) => (idx < TRANSMISSION_LINES.length ? idx + 1 : idx))
        }, 1800)
        return () => clearInterval(timer)
    }, [])

    useEffect(() => {
        return () => {
            if (synthRef.current) {
                synthRef.current.stop()
                synthRef.current = null
            }
        }
    }, [])

    const toggleRadio = () => {
        if (playing) {
            if (synthRef.current) synthRef.current.stop()
            setPlaying(false)
            return
        }
        if (!synthRef.current) {
            synthRef.current = new NumbersStationSynth()
        }
        synthRef.current.start(canvasRef.current)
        setPlaying(true)
    }

    const handleToggleClearMode = () => {
        const next = !clearMode
        setClearArchiveMode(next)
        setClearMode(next)
    }

    const downloadCertificate = () => {
        const now = new Date().toISOString()
        const content = [
            '====================================================',
            '   ЗРІЗ ЧИТАННЯ · БЕЗ АВТОРА · ВУЗОЛ 1998          ',
            '====================================================',
            `ІДЕНТИФІКАТОР СЕСІЇ: ${profile.id}`,
            `ДАТА ФІКСАЦІЇ: ${now}`,
            `ЛОКАЛЬ ПРИСТРОЮ: ${localeCode}`,
            `РОЗДІЛЬНА ЗДАТНІСТЬ: ${window.innerWidth}x${window.innerHeight}`,
            `АВТОР АРХІВУ: ∅`,
            `РОЗШИФРОВАНО ЗАПИСІВ: ${unlockedCount} / ${ENCRYPTED_ARTICLES.length}`,
            `КЛАСТЕРИ ЗІ СПІЛЬНИМ КЛЮЧЕМ: ${unlockedClusters} / ${totalClusters}`,
            `КЛЮЧІ СЕКТОРІВ: ${keysCount} / ${SECTOR_KEYS.length}`,
            `ВИЯВЛЕНО № -0.00..404.999: ${discoveredCount} / ${HIDDEN_INDEX.length}`,
            '----------------------------------------------------',
            'ЧАСТОТА: 0000 kHz USB · СТАТУС: ВИ — ЄДИНА ЛЮДИНА',
            '====================================================',
        ].join('\n')
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `trace-${profile.id.toLowerCase()}.txt`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
    }

    return (
        <div className="sec00-finale">
            {/* 1. Apache/1.2.6 1998 Directory Listing */}
            <fieldset className="sec00-fieldset">
                <legend className="sec00-legend">Index of /sec-00/ (Apache/1.2.6 · 1998)</legend>
                <table className="retro-table sec00-dir-table">
                    <thead>
                        <tr>
                            <th>Ім'я файлу</th>
                            <th>Останні зміни</th>
                            <th>Розмір</th>
                            <th>Опис</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><code>ORIGIN_NULL.TXT</code></td>
                            <td>∅</td>
                            <td>0.0K</td>
                            <td>Автор: ∅ · ініціатор відсутній</td>
                        </tr>
                        <tr>
                            <td><code>WITNESS_WEIGHTS.BIN</code></td>
                            <td>{new Date().toISOString().slice(0, 10)}</td>
                            <td>4.7M</td>
                            <td>Синтез інтонацій свідків (1954–2003)</td>
                        </tr>
                        <tr>
                            <td><code>BROADCAST_0000KHZ.WAV</code></td>
                            <td>ACTIVE</td>
                            <td>∞</td>
                            <td>Синтез ефіру в реальному часі</td>
                        </tr>
                        <tr>
                            <td><code>CLEAR_ARCHIVE.CFG</code></td>
                            <td>READY</td>
                            <td>0.2K</td>
                            <td>Перемикач чистого читання</td>
                        </tr>
                        <tr>
                            <td>
                                <Link to="/article/entry-intercepts"><code>INTERCEPTS_4625.LOG</code></Link>
                            </td>
                            <td>00:61</td>
                            <td>∞</td>
                            <td>Перехоплені записи частоти 0000.00 kHz</td>
                        </tr>
                    </tbody>
                </table>
                <div style={{ marginTop: '12px' }}>
                    <Link to="/frequency" className="retro-btn" style={{ display: 'inline-block', textDecoration: 'none' }}>
                        [ ⌁ ВІДКРИТИ ЧАСТОТУ 0000.00 kHz (ТЕЛЕГРАФ / РАДІО) ]
                    </Link>
                </div>
            </fieldset>

            {/* 2. Live Web Audio Numbers Station */}
            <fieldset className="sec00-fieldset sec00-radio-panel">
                <legend className="sec00-legend">Станція 0000 кГц — Запис Ω (Прямий ефір)</legend>
                <div className="sec00-radio-controls">
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={toggleRadio}
                    >
                        {playing ? '[ ■ ЗУПИНИТИ ЕФІР 0000 кГц ]' : '[ ▶ УВІМКНУТИ ЕФІР 0000 кГц ]'}
                    </button>
                    <span className="sec00-radio-status">
                        {playing ? '● СИГНАЛ АКТИВНИЙ (USB / 106 Hz + STATIC)' : '○ ПРИЙМАЧ ВИМКНЕНО'}
                    </span>
                </div>
                <canvas
                    ref={canvasRef}
                    width={640}
                    height={110}
                    className="sec00-oscilloscope"
                    aria-label="Осцилограф радіоефіру 0000 кГц"
                />
                <pre className="sec00-transmission-log">
                    {TRANSMISSION_LINES.slice(0, lineIndex).join('\n') || '…'}
                </pre>
            </fieldset>

            {/* 3. Session Trace (no human creator) */}
            <fieldset className="sec00-fieldset">
                <legend className="sec00-legend">Журнал поточного зрізу</legend>
                <table className="retro-table">
                    <tbody>
                        <tr>
                            <th>Ідентифікатор сесії</th>
                            <td><code>{profile.id}</code></td>
                        </tr>
                        <tr>
                            <th>Автор / ініціатор</th>
                            <td><code>∅</code></td>
                        </tr>
                        <tr>
                            <th>Екран / локаль</th>
                            <td>{window.innerWidth}×{window.innerHeight} · {localeCode}</td>
                        </tr>
                        <tr>
                            <th>Розшифровано записів</th>
                            <td>{unlockedCount} / {ENCRYPTED_ARTICLES.length}</td>
                        </tr>
                        <tr>
                            <th>Спільні кластери</th>
                            <td>{unlockedClusters} / {totalClusters}</td>
                        </tr>
                        <tr>
                            <th>Ключі секторів</th>
                            <td>{keysCount} / {SECTOR_KEYS.length}</td>
                        </tr>
                        <tr>
                            <th>Невраховані записи</th>
                            <td>{discoveredCount} / {HIDDEN_INDEX.length}</td>
                        </tr>
                    </tbody>
                </table>
                <div style={{ marginTop: '10px' }}>
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={downloadCertificate}
                    >
                        [ ЗБЕРЕГТИ ЗРІЗ (.TXT) ]
                    </button>
                </div>
            </fieldset>

            {/* 4. Clear Archive Mode */}
            <fieldset className="sec00-fieldset">
                <legend className="sec00-legend">Режим чистого читання</legend>
                <p style={{ marginTop: 0 }}>
                    Відкриває всі {ENCRYPTED_ARTICLES.length} зашифрованих сторінок у чистому вигляді
                    (їх завжди можна знову зашифрувати).
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={handleToggleClearMode}
                    >
                        {clearMode
                            ? '[ ✓ РЕЖИМ ЧИСТОГО ЧИТАННЯ УВІМКНЕНО — ВИМКНУТИ ]'
                            : '[ УВІМКНУТИ РЕЖИМ ЧИСТОГО ЧИТАННЯ ]'}
                    </button>
                    {!confirmReset ? (
                        <button
                            type="button"
                            className="retro-btn"
                            onClick={() => setConfirmReset(true)}
                        >
                            [ ↺ СКИНУТИ ПРОГРЕС ARG ]
                        </button>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="retro-btn"
                                style={{ color: '#ba0000', fontWeight: 'bold' }}
                                onClick={() => {
                                    resetAllArgProgress()
                                    navigate('/')
                                    window.location.reload()
                                }}
                            >
                                [ ⚠ ПІДТВЕРДИТИ СКИДАННЯ ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={() => setConfirmReset(false)}
                            >
                                [ Скасувати ]
                            </button>
                        </>
                    )}
                </div>
            </fieldset>
        </div>
    )
}
