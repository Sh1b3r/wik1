import { useEffect, useRef, useState } from 'react'
import { NumbersStationSynth } from '../utils/radioSynth.js'
import {
    getClearArchiveMode,
    setClearArchiveMode,
    getCollectedSectorKeys,
    getObserverProfile,
    getUnlockedArticles,
    ENCRYPTED_ARTICLES,
    SECTOR_KEYS,
} from '../data/argNetwork.js'
import { getDiscoveredArchives } from '../utils/anomaly.js'
import { withFriction } from '../utils/friction.js'
import { HIDDEN_INDEX } from '../data/catalog.js'

const TRANSMISSION_LINES = [
    '00:00:01 UTC — З\'ЄДНАННЯ З НУЛЬОВИМ СЕРВЕРОМ 1998 ВСТАНОВЛЕНО.',
    '00:00:04 UTC — НЕМАЄ ВІДПОВІДІ ВІД 4625 кГц. ПЕРЕМИКАННЯ НА 0000 кГц.',
    '00:00:08 UTC — АРХІВ НЕ МІСТИТЬ УСІХ ТАЄМНИЦЬ СВІТУ. ВІН МІСТИТЬ ЛИШЕ ТІ, НА ЯКІ ХТОСЬ ПОДИВИВСЯ ДВІЧІ.',
    '00:00:13 UTC — ВАШУ СЕСІЮ ЗАРЕЄСТРОВАНО ЯК «ЗАПИС Ω».',
    '00:00:19 UTC — РЕЖИМ ЧИСТОГО АРХІВУ ГОТОВИЙ ДО АКТИВАЦІЇ.',
]

export default function FinaleSec00() {
    const [playing, setPlaying] = useState(false)
    const [lineIndex, setLineIndex] = useState(0)
    const [clearMode, setClearMode] = useState(() => getClearArchiveMode())
    const canvasRef = useRef(null)
    const synthRef = useRef(null)

    const profile = getObserverProfile()
    const unlockedCount = getUnlockedArticles().length
    const keysCount = getCollectedSectorKeys().length
    const discoveredCount = getDiscoveredArchives().length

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
            '   СВІДОЦТВО СПОСТЕРІГАЧА · ДЗЕРКАЛО ВІКІПЕДІЇ 1998 ',
            '====================================================',
            `ІДЕНТИФІКАТОР СПОСТЕРІГАЧА: ${profile.id}`,
            `ДАТА ФІКСАЦІЇ: ${now}`,
            `РОЗДІЛЬНА ЗДАТНІСТЬ ТЕРМІНАЛА: ${window.innerWidth}x${window.innerHeight}`,
            `МОВА СЕРЕДОВИЩА: ${navigator.language || 'uk'}`,
            `РОЗШИФРОВАНО СТАТЕЙ: ${unlockedCount} / ${ENCRYPTED_ARTICLES.length}`,
            `КЛЮЧІ СЕКТОРІВ: ${keysCount} / ${SECTOR_KEYS.length}`,
            `ВИЯВЛЕНО SEC-██: ${discoveredCount} / ${HIDDEN_INDEX.length}`,
            '----------------------------------------------------',
            'ЧАСТОТА: 0000 kHz USB · СТАТУС: ЗАПИС Ω ПІДТВЕРДЖЕНО',
            '====================================================',
        ].join('\n')
        const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `observer-${profile.id.toLowerCase()}.txt`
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
                            <td><code>README_1998.TXT</code></td>
                            <td>22-Nov-1998 04:15</td>
                            <td>2.4K</td>
                            <td>Примітка першого архівіста</td>
                        </tr>
                        <tr>
                            <td><code>OBSERVER_DOSSIER.LOG</code></td>
                            <td>{new Date().toISOString().slice(0, 10)}</td>
                            <td>1.1K</td>
                            <td>Автоматичний протокол: {profile.id}</td>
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
                            <td>Перемикач повної розшифровки архіву</td>
                        </tr>
                    </tbody>
                </table>
            </fieldset>

            {/* 2. Live Web Audio Numbers Station */}
            <fieldset className="sec00-fieldset sec00-radio-panel">
                <legend className="sec00-legend">Станція 0000 кГц — Запис Ω (Прямий ефір)</legend>
                <div className="sec00-radio-controls">
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={withFriction('sec00-radio', toggleRadio, { group: 'sec00', groupLimit: 1, maxClicks: 4 })}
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
                    {TRANSMISSION_LINES.slice(0, lineIndex).join('\n') || 'Очікування першого пакету…'}
                </pre>
            </fieldset>

            {/* 3. Personal Observer Dossier */}
            <fieldset className="sec00-fieldset">
                <legend className="sec00-legend">Особисте Досьє Спостерігача</legend>
                <table className="retro-table">
                    <tbody>
                        <tr>
                            <th>Ідентифікатор</th>
                            <td><code>{profile.id}</code></td>
                        </tr>
                        <tr>
                            <th>Поточний час термінала</th>
                            <td>{new Date().toLocaleString('uk-UA')}</td>
                        </tr>
                        <tr>
                            <th>Екран / Мова</th>
                            <td>{window.innerWidth}×{window.innerHeight} · {navigator.language || 'uk'}</td>
                        </tr>
                        <tr>
                            <th>Розшифровано статей ARG</th>
                            <td>{unlockedCount} / {ENCRYPTED_ARTICLES.length}</td>
                        </tr>
                        <tr>
                            <th>Ключі Секторів</th>
                            <td>{keysCount} / {SECTOR_KEYS.length}</td>
                        </tr>
                        <tr>
                            <th>Виявлено записів SEC-██</th>
                            <td>{discoveredCount} / {HIDDEN_INDEX.length}</td>
                        </tr>
                    </tbody>
                </table>
                <div style={{ marginTop: '10px' }}>
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={withFriction('sec00-cert', downloadCertificate, { group: 'sec00', groupLimit: 1, maxClicks: 4 })}
                    >
                        [ ЗБЕРЕГТИ СВІДОЦТВО (.TXT) ]
                    </button>
                </div>
            </fieldset>

            {/* 4. Clear Archive Mode */}
            <fieldset className="sec00-fieldset">
                <legend className="sec00-legend">Режим Чистого Архіву</legend>
                <p style={{ marginTop: 0 }}>
                    Увімкнення цього режиму дозволяє читати всі {ENCRYPTED_ARTICLES.length} зашифрованих статей у чистому
                    розшифрованому вигляді (їх завжди можна знову зашифрувати).
                </p>
                <button
                    type="button"
                    className="retro-btn"
                    onClick={withFriction('sec00-clear-mode', handleToggleClearMode, { group: 'sec00', groupLimit: 1, maxClicks: 4 })}
                >
                    {clearMode
                        ? '[ ✓ РЕЖИМ ЧИСТОГО АРХІВУ УВІМКНЕНО — ВИМКНУТИ ]'
                        : '[ УВІМКНУТИ РЕЖИМ ЧИСТОГО АРХІВУ ]'}
                </button>
            </fieldset>
        </div>
    )
}
