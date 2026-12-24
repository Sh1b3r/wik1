import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
    CIPHER_LABELS,
    decryptTextBySpec,
    encryptTextBySpec,
} from '../utils/ciphers.js'
import {
    ENCRYPTED_ARTICLES,
    SECTOR_KEYS,
    getCollectedSectorKeys,
    getUnlockedArticles,
    isFinaleUnlocked,
    tryOmegaOverride,
} from '../data/argNetwork.js'
import { getIndexEntry } from '../data/catalog.js'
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

    const unlockedSet = new Set(getUnlockedArticles())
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
            setOverrideErr('ДОСТУП ВІДХИЛЕНО: зберіть усі 7 ключів або введіть коректний код ОМЕГА.')
        }
    }

    return (
        <main className="mw-content-container">
            <div className="content terminal-page">
                <h1>Термінал Дешифратора &amp; Шлюз /sec-00/</h1>
                <p className="terminal-subtitle">
                    Універсальна ретро-утиліта (редакція 1998 року) для розкриття перехоплених маргіналій,
                    читання зашифрованих статей і відстеження 7 Ключів Секторів.
                </p>

                <div className="terminal-tabs">
                    <button
                        type="button"
                        className={activeTab === 'workbench' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('workbench')}
                    >
                        [ 1. ДЕШИФРАТОР ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'map' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('map')}
                    >
                        [ 2. МАПА ARG ({collectedKeys.length}/{SECTOR_KEYS.length}) ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'sec00' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('sec00')}
                    >
                        [ 3. ШЛЮЗ /sec-00/ {finaleOpen ? '★' : '🔒'} ]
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
                            Вхідний текст / шифрограма:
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
                            <button type="button" className="retro-btn" onClick={handleDecode}>
                                [ ДЕКОДУВАТИ ↓ ]
                            </button>
                            <button type="button" className="retro-btn" onClick={handleEncode}>
                                [ ЗАШИФРУВАТИ ↓ ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={() => {
                                    setInputText('')
                                    setOutputText('')
                                }}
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
                            placeholder="Тут з'явиться розшифрований текст…"
                        />
                    </fieldset>
                )}

                {activeTab === 'map' && (
                    <div className="terminal-map-wrap">
                        <fieldset className="sec00-fieldset">
                            <legend className="sec00-legend">
                                Прогрес: {collectedKeys.length} / {SECTOR_KEYS.length} Ключів Секторів · {unlockedSet.size} / {ENCRYPTED_ARTICLES.length} статей відкрито
                            </legend>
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
                                                {has ? `✓ ${sk.token}` : '[ ЗАБЛОКОВАНО ]'}
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </fieldset>

                        <fieldset className="sec00-fieldset">
                            <legend className="sec00-legend">Реєстр усіх 18 зашифрованих записів</legend>
                            <table className="retro-table">
                                <thead>
                                    <tr>
                                        <th>Сектор</th>
                                        <th>Стаття</th>
                                        <th>Шифр</th>
                                        <th>Джерело підказки</th>
                                        <th>Статус</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ENCRYPTED_ARTICLES.map((entry) => {
                                        const meta = getIndexEntry(entry.slug)
                                        const sourceMeta = getIndexEntry(entry.clueSourceSlug)
                                        const isOpen = unlockedSet.has(entry.slug)
                                        return (
                                            <tr key={entry.slug}>
                                                <td><code>{entry.sector}</code>{entry.tier === 'keystone' ? ' ★' : ''}</td>
                                                <td>
                                                    <Link to={`/article/${entry.slug}`}>
                                                        {meta?.id || entry.slug}
                                                    </Link>
                                                </td>
                                                <td><code>{CIPHER_LABELS[entry.cipherType] || entry.cipherType}</code></td>
                                                <td>
                                                    <Link to={`/article/${entry.clueSourceSlug}`}>
                                                        {sourceMeta?.id || entry.clueSourceSlug}
                                                    </Link>{' '}
                                                    <small>({entry.clueCipher})</small>
                                                </td>
                                                <td>
                                                    {isOpen
                                                        ? <span className="status-open">[ВІДКРИТО]</span>
                                                        : <span className="status-locked">[ЗАШИФРОВАНО]</span>}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </fieldset>
                    </div>
                )}

                {activeTab === 'sec00' && (
                    finaleOpen ? (
                        <FinaleSec00 />
                    ) : (
                        <fieldset className="sec00-fieldset">
                            <legend className="sec00-legend">Шлюз Сектора 00 (/sec-00/) — ДОСТУП ЗАБЛОКОВАНО</legend>
                            <p>
                                Для активації фінальної передачі <b>«0000 кГц»</b> та отримання особистого досьє
                                Спостерігача необхідно зібрати всі <b>7 Ключів Секторів</b> (зараз:{' '}
                                <b>{collectedKeys.length} / {SECTOR_KEYS.length}</b>).
                            </p>
                            <p>
                                Розшифрування починається з маргіналій у відкритих статтях — наприклад,{' '}
                                <Link to="/article/fermi-paradox">Парадокс Фермі</Link>,{' '}
                                <Link to="/article/mariana-trench">Маріанський жолоб</Link> або{' '}
                                <Link to="/article/phaistos">Фестський диск</Link>.
                            </p>
                            <hr className="retro-hr" />
                            <form className="decryptor-form" onSubmit={handleOverride}>
                                <label htmlFor="omega-input" className="decryptor-label">
                                    АВАРІЙНИЙ КОД ДОСТУПУ (якщо маєте):
                                </label>
                                <input
                                    id="omega-input"
                                    type="text"
                                    className="retro-input decryptor-input"
                                    placeholder="ОМЕГА-...."
                                    value={overrideInput}
                                    onChange={(e) => {
                                        setOverrideInput(e.target.value)
                                        if (overrideErr) setOverrideErr('')
                                    }}
                                />
                                <button type="submit" className="retro-btn">[ ВІДКРИТИ /sec-00/ ]</button>
                            </form>
                            {overrideErr && <div className="decryptor-error">{overrideErr}</div>}
                        </fieldset>
                    )
                )}
            </div>
        </main>
    )
}
