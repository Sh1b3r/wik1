import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
    CIPHER_LABELS,
    decryptTextBySpec,
    encryptTextBySpec,
} from '../utils/ciphers.js'
import {
    SECTOR_KEYS,
    getCollectedSectorKeys,
    isFinaleUnlocked,
    tryOmegaOverride,
} from '../data/argNetwork.js'
import { randomFakeCount } from '../data/fun.js'
import { withFriction } from '../utils/friction.js'
import FinaleSec00 from '../components/FinaleSec00.jsx'

const TOOL_CIPHERS = [
    'base64',
    'hex',
    'binary',
    'morse',
    'rot13',
    'atbash',
    'caesar',
    'vigenere',
    'enigma-1978',
    'enigma-1987',
]

export default function TerminalPage({ defaultTab = 'workbench' }) {
    const [searchParams] = useSearchParams()
    const initialCipher = searchParams.get('cipher') || 'morse'
    const initialInput = searchParams.get('input') || ''

    const [activeTab, setActiveTab] = useState(
        defaultTab === 'sec00' ? 'sec00' : 'workbench'
    )
    const [cipher, setCipher] = useState(
        TOOL_CIPHERS.includes(initialCipher) ? initialCipher : 'base64'
    )
    const [param, setParam] = useState('')
    const [inputText, setInputText] = useState(initialInput)
    const [outputText, setOutputText] = useState(() =>
        initialInput ? decryptTextBySpec(initialInput, initialCipher, null) : ''
    )

    const [overrideInput, setOverrideInput] = useState('')
    const [overrideErr, setOverrideErr] = useState('')
    const [, forceRefresh] = useState(0)

    const fakeTotal = useMemo(() => randomFakeCount(), [activeTab])

    useEffect(() => {
        document.title = activeTab === 'sec00'
            ? '/sec-00/ — Нульовий сервер 1998'
            : 'Дешифратор 1998 — Вікіпедія'
    }, [activeTab])

    useEffect(() => {
        const qCipher = searchParams.get('cipher')
        const qInput = searchParams.get('input')
        if (qCipher && TOOL_CIPHERS.includes(qCipher)) {
            setCipher(qCipher)
        }
        if (qInput !== null) {
            setInputText(qInput)
            const c = qCipher && TOOL_CIPHERS.includes(qCipher) ? qCipher : cipher
            setOutputText(decryptTextBySpec(qInput, c, param || null))
            setActiveTab('workbench')
        }
    }, [searchParams])

    const collectedKeys = getCollectedSectorKeys()
    const collectedKeyIds = new Set(collectedKeys.map((k) => k.id))
    const finaleOpen = isFinaleUnlocked()

    const handleDecode = () => {
        const p = cipher === 'caesar' ? Number(param || 3) : param || undefined
        setOutputText(decryptTextBySpec(inputText, cipher, p))
    }

    const handleEncode = () => {
        const p = cipher === 'caesar' ? Number(param || 3) : param || undefined
        setOutputText(encryptTextBySpec(inputText, cipher, p))
    }

    const handleOverride = (e) => {
        e.preventDefault()
        if (tryOmegaOverride(overrideInput)) {
            setOverrideErr('')
            setOverrideInput('')
            forceRefresh((n) => n + 1)
        } else {
            setOverrideErr('ДОСТУП ВІДХИЛЕНО.')
        }
    }

    return (
        <main className="mw-content-container">
            <div className="content terminal-page">
                <h1>Термінал Дешифратора &amp; Шлюз /sec-00/</h1>
                <p className="terminal-subtitle">
                    Універсальна утиліта обробки текстових спотворень (редакція 1998 року).
                    Пошкоджених записів у каталозі: <code>{fakeTotal}</code>.
                </p>

                <div className="terminal-tabs">
                    <button
                        type="button"
                        className={activeTab === 'workbench' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-workbench', () => setActiveTab('workbench'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ 1. ДЕШИФРАТОР ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'map' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-map', () => setActiveTab('map'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ 2. МАТРИЦЯ СЕКТОРІВ ({collectedKeys.length}/{SECTOR_KEYS.length}) ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'sec00' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-sec00', () => setActiveTab('sec00'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ 3. ШЛЮЗ /sec-00/ {finaleOpen ? '★' : ''} ]
                    </button>
                </div>

                {activeTab === 'workbench' && (
                    <fieldset className="sec00-fieldset">
                        <legend className="sec00-legend">Універсальний Дешифратор 1998</legend>
                        <div className="terminal-controls-row">
                            <label>
                                Алгоритм:{' '}
                                <select
                                    className="retro-input"
                                    value={cipher}
                                    onChange={(e) => setCipher(e.target.value)}
                                >
                                    {TOOL_CIPHERS.map((c) => (
                                        <option key={c} value={c}>{CIPHER_LABELS[c] || c}</option>
                                    ))}
                                </select>
                            </label>
                            {(cipher === 'caesar' || cipher === 'vigenere') && (
                                <label>
                                    {cipher === 'caesar' ? 'Зсув (число): ' : 'Ключ (UK): '}
                                    <input
                                        type="text"
                                        className="retro-input"
                                        value={param}
                                        onChange={(e) => setParam(e.target.value)}
                                        placeholder={cipher === 'caesar' ? '3' : 'ПРОМІНЬ'}
                                    />
                                </label>
                            )}
                        </div>

                        <label className="terminal-field-label" htmlFor="terminal-input">
                            Вхідний текст:
                        </label>
                        <textarea
                            id="terminal-input"
                            className="retro-input terminal-textarea"
                            rows={4}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder="Вставте Base64, Hex, Binary, Морзе, ROT13, Атбаш або Enigma…"
                        />

                        <div className="terminal-btn-row">
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={withFriction('terminal-decode', handleDecode, { group: 'terminal-actions', groupLimit: 1, maxClicks: 12 })}
                            >
                                [ ДЕКОДУВАТИ ↓ ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={withFriction('terminal-encode', handleEncode, { group: 'terminal-actions', groupLimit: 1, maxClicks: 12 })}
                            >
                                [ ЗАШИФРУВАТИ ↓ ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={withFriction(
                                    'terminal-clear',
                                    () => {
                                        setInputText('')
                                        setOutputText('')
                                    },
                                    { group: 'terminal-actions', groupLimit: 1, maxClicks: 12 }
                                )}
                            >
                                [ ОЧИСТИТИ ]
                            </button>
                        </div>

                        <label className="terminal-field-label" htmlFor="terminal-output">
                            Результат:
                        </label>
                        <textarea
                            id="terminal-output"
                            className="retro-input terminal-textarea terminal-output"
                            rows={4}
                            readOnly
                            value={outputText}
                            placeholder="Тут з'явиться результат…"
                        />
                    </fieldset>
                )}

                {activeTab === 'map' && (
                    <fieldset className="sec00-fieldset">
                        <legend className="sec00-legend">
                            Матриця Секторів: {collectedKeys.length} / {SECTOR_KEYS.length}
                        </legend>
                        <p style={{ marginTop: 0 }}>
                            Невідома кількість статей у каталозі містить перехресні примітки індексатора.
                            Індекс спотворень: <code>{fakeTotal}</code>.
                        </p>
                        <div className="sector-keys-grid">
                            {SECTOR_KEYS.map((sk) => {
                                const has = collectedKeyIds.has(sk.id)
                                return (
                                    <div key={sk.id} className={has ? 'sector-key-card unlocked' : 'sector-key-card'}>
                                        <div className="sector-key-head">
                                            <strong>{sk.id}</strong> · {sk.sector}
                                        </div>
                                        <div className="sector-key-label">{sk.label}</div>
                                        <div className="sector-key-token">
                                            {has ? `✓ ${sk.token}` : '[ ??? ]'}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </fieldset>
                )}

                {activeTab === 'sec00' && (
                    finaleOpen ? (
                        <FinaleSec00 />
                    ) : (
                        <fieldset className="sec00-fieldset">
                            <legend className="sec00-legend">Шлюз Сектора 00 (/sec-00/)</legend>
                            <p>
                                Потрібно <b>{SECTOR_KEYS.length}</b> фрагментів ключів (зібрано:{' '}
                                <b>{collectedKeys.length} / {SECTOR_KEYS.length}</b>).
                            </p>
                            <hr className="retro-hr" />
                            <form className="decryptor-inline-form" onSubmit={handleOverride}>
                                <label htmlFor="omega-input" className="decryptor-label">
                                    Код:
                                </label>
                                <input
                                    id="omega-input"
                                    type="text"
                                    className="retro-input decryptor-input"
                                    placeholder="..."
                                    value={overrideInput}
                                    onChange={(e) => {
                                        setOverrideInput(e.target.value)
                                        if (overrideErr) setOverrideErr('')
                                    }}
                                />
                                <button type="submit" className="retro-btn">[ OK ]</button>
                            </form>
                            {overrideErr && <div className="decryptor-error-quiet">{overrideErr}</div>}
                        </fieldset>
                    )
                )}
            </div>
        </main>
    )
}
