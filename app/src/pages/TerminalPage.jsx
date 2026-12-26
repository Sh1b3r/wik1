import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
    AFFINE_VALID_A,
    MACHINE_CIPHERS,
    autoScanCipherCandidates,
    decryptTextBySpec,
    detectCipherFormatHint,
    encryptTextBySpec,
    getMachineCipherMeta,
    getSelfEncodedCipherName,
    scoreReadability,
} from '../utils/ciphers.js'
import { findExactArticleMatch, getIndexEntry, searchArticles } from '../data/catalog.js'
import {
    SECTOR_KEYS,
    getArchiveProgression,
    getCollectedSectorKeys,
    isFinaleUnlocked,
    tryOmegaOverride,
} from '../data/argNetwork.js'
import FinaleSec00 from '../components/FinaleSec00.jsx'

const ROMAN_STAGES = ['I', 'II', 'III']

function makeStage(cipherType = 'base64', dir = 'decode') {
    const meta = getMachineCipherMeta(cipherType)
    return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        cipherType,
        dir,
        param: meta?.defaultParam ?? '',
    }
}

function parseAffine(val) {
    const parts = String(val || '5,8').split(/[,:\s]+/).map(Number)
    const a = AFFINE_VALID_A.includes(parts[0]) ? parts[0] : AFFINE_VALID_A[0]
    const b = Number.isNaN(parts[1]) ? 8 : ((parts[1] % 26) + 26) % 26
    return { a, b }
}

export default function TerminalPage({ defaultTab = 'workbench' }) {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const initialInput = searchParams.get('input') || ''

    const [activeTab, setActiveTab] = useState(
        defaultTab === 'sec00' ? 'sec00' : 'workbench'
    )
    const [inputText, setInputText] = useState(initialInput)
    const [stages, setStages] = useState(() => [makeStage('base64', 'decode')])
    const [copied, setCopied] = useState(false)
    const [showGuide, setShowGuide] = useState(true)
    const [scanResults, setScanResults] = useState(null)

    const [overrideInput, setOverrideInput] = useState('')
    const [overrideErr, setOverrideErr] = useState(false)
    const [, forceRefresh] = useState(0)

    useEffect(() => {
        document.title = activeTab === 'sec00' ? '/sec-00/' : '// Дешифратор 1998'
    }, [activeTab])

    useEffect(() => {
        const qInput = searchParams.get('input')
        if (qInput !== null) {
            setInputText(qInput)
            setScanResults(null)
            setActiveTab('workbench')
        }
    }, [searchParams])

    const cipherOptions = useMemo(
        () =>
            MACHINE_CIPHERS.map((c, idx) => ({
                id: c.id,
                paramKind: c.paramKind,
                defaultParam: c.defaultParam,
                min: c.min,
                max: c.max,
                label: `${String(idx + 1).padStart(2, '0')} · ${c.name} [${getSelfEncodedCipherName(c.id, c.defaultParam)}]`,
            })),
        []
    )

    const outputText = useMemo(() => {
        if (!inputText) return ''
        let current = inputText
        for (const stage of stages) {
            const meta = getMachineCipherMeta(stage.cipherType)
            let param = stage.param
            if (meta?.paramKind === 'number') {
                param = Number(stage.param || meta.defaultParam || 3)
            } else if (meta?.paramKind === 'text' && !String(stage.param || '').trim()) {
                param = meta.defaultParam
            } else if (meta?.paramKind === 'affine' && !String(stage.param || '').trim()) {
                param = meta.defaultParam || '5,8'
            }
            current = stage.dir === 'encode'
                ? encryptTextBySpec(current, stage.cipherType, param)
                : decryptTextBySpec(current, stage.cipherType, param)
        }
        return current
    }, [inputText, stages])

    const resonance = useMemo(() => scoreReadability(outputText), [outputText])
    const formatHint = useMemo(() => detectCipherFormatHint(inputText), [inputText])

    const collectedKeys = getCollectedSectorKeys()
    const collectedKeyIds = new Set(collectedKeys.map((k) => k.id))
    const finaleOpen = isFinaleUnlocked()
    const progression = getArchiveProgression()

    const updateStage = (idx, patch) => {
        setStages((prev) =>
            prev.map((st, i) => {
                if (i !== idx) return st
                if (patch.cipherType && patch.cipherType !== st.cipherType) {
                    const meta = getMachineCipherMeta(patch.cipherType)
                    return {
                        ...st,
                        ...patch,
                        param: meta?.defaultParam ?? '',
                    }
                }
                return { ...st, ...patch }
            })
        )
    }

    const addStage = () => {
        setStages((prev) => (prev.length >= 3 ? prev : [...prev, makeStage('caesar', 'decode')]))
    }

    const removeStage = () => {
        setStages((prev) => (prev.length <= 1 ? prev : prev.slice(0, -1)))
    }

    const ARCHIVE_CHIP_TERMS = new Set([
        'SECTOR', 'VECTOR', 'SIGNAL', 'DEPTH', 'YEAR', 'ARCHIVE', 'COPY', 'NOISE',
        'KHZ', 'MHZ', 'KMS', 'BLY', 'MLY', 'FOLIO', 'KEY', 'STATION', 'COORD',
        'FREQ', 'CODEX', 'ORBIT', 'PULSE', 'DRIFT', 'BEACON', 'SPECTRUM', 'TRENCH',
        'PRESSURE', 'SONAR', 'SHELF', 'VENT', 'BORE', 'BASIN', 'CORE', 'LINEAR',
        'GLYPH', 'MIRROR', 'SCRIPT', 'INDEX', 'SEAL', 'FLIGHT', 'CABIN', 'PORT',
        'ROUTE', 'CLOCK', 'HARBOR', 'PASS', 'CHANNEL', 'CARRIER', 'BUZZER', 'FRAME',
        'TAPE', 'UPLOAD', 'VOICE', 'TEST', 'LEVEL', 'STONE', 'PILLAR', 'GEAR',
        'TUNNEL', 'WALL', 'SHAFT', 'BLOCK', 'BRONZE', 'BASALT', 'HUM', 'SHADOW',
        'LIGHT', 'NERVE', 'FEVER', 'SLEEP', 'ECHO', 'TISSUE', 'SENSE', 'ENTRY',
        'LOG', 'TRACE', 'VOID', 'FLASH', 'HOTSPOT', 'PRIME', 'CHART', 'SILENT',
        'BLAST', 'DISC', 'TENT', 'SHIP', 'LINES', 'BURST', 'HORIZON', 'THERMAL',
        'RECOIL', 'GLACIAL', 'DEPOSIT', 'BERLIN', 'EASTNORTHEAST', 'TAMAM', 'SPEED',
        'ICE', 'LOST', 'EMPTY', 'MISSING', 'UNKNOWN', 'ZERO', 'DEEP', 'RUIN',
    ])

    const handleAutoScan = () => {
        const candidates = autoScanCipherCandidates(inputText, 5, {
            bonusScorer: (decoded) => {
                if (findExactArticleMatch(decoded)) return 25
                const words = decoded.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean)
                const archiveHits = words.filter((w) => ARCHIVE_CHIP_TERMS.has(w)).length
                if (archiveHits >= 2) return 22
                if (archiveHits === 1 && words.length <= 3) return 15
                if (decoded.length >= 4 && searchArticles(decoded).length > 0) return 12
                return 0
            },
        })
        setScanResults(candidates)
    }

    const applyCandidate = (cand) => {
        setStages([{
            id: `scan-${Date.now()}`,
            cipherType: cand.cipherType,
            dir: 'decode',
            param: cand.param ?? '',
        }])
    }

    const handleSendToSearch = () => {
        const q = outputText.trim()
        if (!q) return
        const exactSlug = findExactArticleMatch(q)
        if (exactSlug) {
            navigate(`/article/${exactSlug}`)
            return
        }
        const matches = searchArticles(q)
        if (matches.length === 1) {
            navigate(`/article/${matches[0].slug}`)
            return
        }
        navigate(`/archive?q=${encodeURIComponent(q)}`)
    }

    const handleCopyOutput = () => {
        if (!outputText) return
        try {
            navigator.clipboard?.writeText(outputText)
            setCopied(true)
            setTimeout(() => setCopied(false), 1200)
        } catch {
            // ignore clipboard failures
        }
    }

    const handleOverride = (e) => {
        e.preventDefault()
        if (tryOmegaOverride(overrideInput)) {
            setOverrideErr(false)
            setOverrideInput('')
            forceRefresh((n) => n + 1)
        } else {
            setOverrideErr(true)
        }
    }

    return (
        <main className="mw-content-container">
            <div className="content terminal-page cipher-machine-shell">
                <div className="frequency-header-row">
                    <h1 className="cipher-machine-title">// Дешифратор 1998</h1>
                    <button
                        type="button"
                        className="retro-btn"
                        onClick={() => setShowGuide((v) => !v)}
                    >
                        {showGuide ? '[ − Сховати інструкцію ]' : '[ ? Як розшифровувати ]'}
                    </button>
                </div>

                {showGuide && (
                    <div className="machine-guide-box">
                        <ol className="machine-guide-list">
                            <li>
                                Відкрийте будь-яку читабельну статтю (з головної або «Усі статті») — внизу абзаців є{' '}
                                <em>виділені курсивом слова</em> та моноширинні чипи (кнопка <code>[⧉]</code> одразу переносить шифр сюди).
                            </li>
                            <li>
                                Вставте шифротекст у поле <strong>Вхід</strong>, підберіть шифр і параметри (<code>−</code>/<code>+</code>) або натисніть{' '}
                                <strong>[ ⚡ Автопідбір ]</strong>, поки шкала <strong>Сигнал</strong> не заповниться (<code>▮▮▮▮▮</code>).
                            </li>
                            <li>
                                Розшифрувавши назву статті (наприклад, <code>ROHONC CODEX</code>), натисніть{' '}
                                <strong>[ ⌕ Шукати у Вікі ]</strong> — відкриється потрібна зашифрована сторінка.
                            </li>
                            <li>
                                Введіть знайдене слово (наприклад, <code>дзеркало</code>) у поле <strong>внизу зашифрованої статті</strong> та натисніть <strong>[ Відкрити ↵ ]</strong>.
                            </li>
                        </ol>
                    </div>
                )}

                <div className="terminal-tabs">
                    <button
                        type="button"
                        className={activeTab === 'workbench' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('workbench')}
                    >
                        [ I · Дешифратор ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'map' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('map')}
                    >
                        [ II · Сектори ({collectedKeys.length}/{SECTOR_KEYS.length}) ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'sec00' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setActiveTab('sec00')}
                    >
                        [ III · /sec-00/ {finaleOpen ? '★' : ''} ]
                    </button>
                </div>

                {activeTab === 'workbench' && (
                    <fieldset className="sec00-fieldset cipher-machine-rack">
                        <legend className="sec00-legend">0x00 · I/O</legend>

                        <label className="terminal-field-label" htmlFor="terminal-input">Вхід:</label>
                        <textarea
                            id="terminal-input"
                            className="retro-input terminal-textarea"
                            rows={3}
                            value={inputText}
                            onChange={(e) => {
                                setInputText(e.target.value)
                                if (scanResults) setScanResults(null)
                            }}
                            placeholder="Вставте шифротекст сюди..."
                        />
                        {formatHint && (
                            <div className="frequency-sub" style={{ fontSize: '0.8rem', color: '#333' }}>
                                Підказка формату: {formatHint}
                            </div>
                        )}

                        <div className="cipher-stage-list">
                            {stages.map((st, idx) => {
                                const meta = getMachineCipherMeta(st.cipherType)
                                const affineVals = meta?.paramKind === 'affine' ? parseAffine(st.param) : null
                                return (
                                    <div key={st.id} className="cipher-stage-row">
                                        <span className="cipher-stage-num">{ROMAN_STAGES[idx]}</span>
                                        <button
                                            type="button"
                                            className="retro-btn cipher-dir-btn"
                                            onClick={() => updateStage(idx, { dir: st.dir === 'decode' ? 'encode' : 'decode' })}
                                            aria-label="Напрямок"
                                        >
                                            {st.dir === 'decode' ? '↓ Декод' : '↑ Код'}
                                        </button>
                                        <select
                                            className="retro-input cipher-stage-select"
                                            value={st.cipherType}
                                            onChange={(e) => updateStage(idx, { cipherType: e.target.value })}
                                            aria-label={ROMAN_STAGES[idx]}
                                        >
                                            {cipherOptions.map((opt) => (
                                                <option key={opt.id} value={opt.id}>
                                                    {opt.label}
                                                </option>
                                            ))}
                                        </select>

                                        {meta?.paramKind === 'number' && (
                                            <div className="cipher-dial-group">
                                                <span className="res-label">
                                                    {st.cipherType === 'caesar' ? 'Зсув:' : st.cipherType === 'railfence' ? 'Рельси:' : 'Стовпці:'}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="retro-btn cipher-dial-btn"
                                                    onClick={() => {
                                                        const cur = Number(st.param || meta.defaultParam || meta.min || 1)
                                                        const next = cur <= (meta.min ?? 1) ? (meta.max ?? 32) : cur - 1
                                                        updateStage(idx, { param: next })
                                                    }}
                                                >
                                                    −
                                                </button>
                                                <span className="cipher-dial-val">{st.param}</span>
                                                <button
                                                    type="button"
                                                    className="retro-btn cipher-dial-btn"
                                                    onClick={() => {
                                                        const cur = Number(st.param || meta.defaultParam || meta.min || 1)
                                                        const next = cur >= (meta.max ?? 32) ? (meta.min ?? 1) : cur + 1
                                                        updateStage(idx, { param: next })
                                                    }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                        )}

                                        {meta?.paramKind === 'affine' && affineVals && (
                                            <div className="cipher-dial-group">
                                                <span className="res-label">a:</span>
                                                <button
                                                    type="button"
                                                    className="retro-btn cipher-dial-btn"
                                                    onClick={() => {
                                                        const nextIdx = (AFFINE_VALID_A.indexOf(affineVals.a) + 1) % AFFINE_VALID_A.length
                                                        updateStage(idx, { param: `${AFFINE_VALID_A[nextIdx]},${affineVals.b}` })
                                                    }}
                                                >
                                                    {affineVals.a}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="retro-btn cipher-dial-btn"
                                                    onClick={() => {
                                                        const nb = (affineVals.b + 25) % 26
                                                        updateStage(idx, { param: `${affineVals.a},${nb}` })
                                                    }}
                                                >
                                                    −
                                                </button>
                                                <span className="cipher-dial-val">{affineVals.b}</span>
                                                <button
                                                    type="button"
                                                    className="retro-btn cipher-dial-btn"
                                                    onClick={() => {
                                                        const nb = (affineVals.b + 1) % 26
                                                        updateStage(idx, { param: `${affineVals.a},${nb}` })
                                                    }}
                                                >
                                                    +
                                                </button>
                                            </div>
                                        )}

                                        {meta?.paramKind === 'text' && (
                                            <div className="cipher-dial-group">
                                                <span className="res-label">Ключ:</span>
                                                <input
                                                    type="text"
                                                    className="retro-input cipher-param-input"
                                                    value={st.param}
                                                    onChange={(e) => updateStage(idx, { param: e.target.value })}
                                                    placeholder="слово..."
                                                    autoComplete="off"
                                                />
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        <div className="terminal-btn-row cipher-machine-actions">
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={handleAutoScan}
                                disabled={!inputText.trim()}
                            >
                                [ ⚡ Автопідбір ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={addStage}
                                disabled={stages.length >= 3}
                            >
                                [ + Крок ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={removeStage}
                                disabled={stages.length <= 1}
                            >
                                [ − Крок ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={() => { setInputText(''); setScanResults(null) }}
                            >
                                [ Очистити ]
                            </button>
                            <div className={`resonance-meter resonance-lv-${resonance}`} aria-label={`Сигнал ${resonance}/5`}>
                                <span className="res-label">Сигнал:</span>{' '}
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <span key={n} className={n <= resonance ? 'res-bar on' : 'res-bar'}>
                                        {n <= resonance ? '▮' : '▯'}
                                    </span>
                                ))}
                                {resonance >= 4 && <span className="res-match"> ЗБІГ</span>}
                            </div>
                        </div>

                        {scanResults !== null && (
                            <div className="autoscan-panel">
                                <div className="autoscan-title">Найбільш читабельні варіанти:</div>
                                {scanResults.length === 0 ? (
                                    <div className="autoscan-empty">
                                        Автоматичних збігів не знайдено — можливо, потрібен текстовий ключ або 2-й крок.
                                    </div>
                                ) : (
                                    scanResults.map((cand, i) => (
                                        <div key={`${cand.cipherType}-${cand.param}-${i}`} className="autoscan-row">
                                            <span className="clue-self-sig">
                                                {cand.name}{cand.param !== null ? ` (${cand.param})` : ''} · {cand.selfLabel}
                                            </span>
                                            <span className="autoscan-score">
                                                {'▮'.repeat(cand.score)}{'▯'.repeat(5 - cand.score)}
                                            </span>
                                            <span className="autoscan-preview">{cand.decoded.slice(0, 80)}</span>
                                            <button
                                                type="button"
                                                className="retro-btn"
                                                onClick={() => applyCandidate(cand)}
                                            >
                                                [ Застосувати ]
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}

                        <label className="terminal-field-label" htmlFor="terminal-output">Результат:</label>
                        <textarea
                            id="terminal-output"
                            className="retro-input terminal-textarea terminal-output"
                            rows={3}
                            readOnly
                            value={outputText}
                            placeholder="Тут з'явиться розшифрований текст..."
                        />

                        <div className="terminal-btn-row cipher-output-actions">
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={handleSendToSearch}
                                disabled={!outputText.trim()}
                            >
                                [ ⌕ Шукати у Вікі ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={handleCopyOutput}
                                disabled={!outputText}
                            >
                                {copied ? '[ ✓ Скопійовано ]' : '[ ⎘ Копіювати ]'}
                            </button>
                        </div>
                    </fieldset>
                )}

                {activeTab === 'map' && (
                    <fieldset className="sec00-fieldset">
                        <legend className="sec00-legend">
                            Карта розслідування · {collectedKeys.length} / {SECTOR_KEYS.length}
                        </legend>
                        <p className="sector-board-intro">
                            Щоб відкрити <code>/sec-00/</code> та частоту <code>0000.00 kHz</code>, достатньо зібрати{' '}
                            <strong>7 ключів секторів</strong> (по одному в кожному розділі). Решта зашифрованих статей — додаткові гілки й чорні фрагменти архіву.
                        </p>
                        <div className="sector-keys-grid">
                            {progression.sectors.map((sec) => {
                                const has = collectedKeyIds.has(sec.keyId)
                                const anchorEntry = getIndexEntry(sec.anchorSlug)
                                const midEntry = getIndexEntry(sec.entrySlug)
                                const keyEntry = getIndexEntry(sec.keystoneSlug)
                                return (
                                    <div key={sec.keyId} className={has ? 'sector-key-card unlocked' : 'sector-key-card'}>
                                        <div className="sector-key-head">
                                            <strong>{sec.keyId} · {sec.label}</strong>
                                        </div>
                                        <div className="sector-key-token">
                                            {has ? `✓ ${sec.token}` : '[ ??? ]'}
                                        </div>
                                        <div className="sector-step-row">
                                            {has ? (
                                                <>
                                                    ✓ Ключ зафіксовано:{' '}
                                                    <Link to={`/article/${sec.keystoneSlug}`}>
                                                        {keyEntry?.id || sec.keystoneSlug}
                                                    </Link>
                                                </>
                                            ) : sec.entryUnlocked ? (
                                                <>
                                                    ◐ Гілку відкрито — шукай підказку у{' '}
                                                    <Link to={`/article/${sec.entrySlug}`}>
                                                        {midEntry?.id || sec.entrySlug}
                                                    </Link>
                                                </>
                                            ) : (
                                                <>
                                                    ○ Почати зі статті:{' '}
                                                    <Link to={`/article/${sec.anchorSlug}`}>
                                                        {anchorEntry?.id || sec.anchorSlug}
                                                    </Link>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        {finaleOpen && (
                            <div style={{ marginTop: '12px' }}>
                                <Link to="/frequency" className="retro-btn" style={{ display: 'inline-block', textDecoration: 'none' }}>
                                    [ ⌁ ПЕРЕЙТИ НА ЧАСТОТУ 0000.00 kHz ]
                                </Link>
                            </div>
                        )}
                    </fieldset>
                )}

                {activeTab === 'sec00' && (
                    finaleOpen ? (
                        <FinaleSec00 />
                    ) : (
                        <fieldset className="sec00-fieldset">
                            <legend className="sec00-legend">/sec-00/</legend>
                            <p className="cipher-machine-count">
                                Зібрано секторів: <b>{collectedKeys.length} / {SECTOR_KEYS.length}</b>
                            </p>
                            <form className="decryptor-inline-form" onSubmit={handleOverride}>
                                <input
                                    id="omega-input"
                                    type="text"
                                    className="retro-input decryptor-input"
                                    placeholder="Код доступу..."
                                    value={overrideInput}
                                    onChange={(e) => {
                                        setOverrideInput(e.target.value)
                                        if (overrideErr) setOverrideErr(false)
                                    }}
                                />
                                <button type="submit" className="retro-btn">[ Відкрити ↵ ]</button>
                                {overrideErr && <span className="decryptor-error-quiet">Не підійшло</span>}
                            </form>
                        </fieldset>
                    )
                )}
            </div>
        </main>
    )
}
