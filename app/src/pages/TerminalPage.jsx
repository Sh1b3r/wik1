import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
    AFFINE_VALID_A,
    MACHINE_CIPHERS,
    decryptTextBySpec,
    encryptTextBySpec,
    getMachineCipherMeta,
    getSelfEncodedCipherName,
    scoreReadability,
} from '../utils/ciphers.js'
import { findSecretSearchMatch, searchArticles } from '../data/catalog.js'
import {
    SECTOR_KEYS,
    getCollectedSectorKeys,
    isFinaleUnlocked,
    tryOmegaOverride,
} from '../data/argNetwork.js'
import { withFriction } from '../utils/friction.js'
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

    const [overrideInput, setOverrideInput] = useState('')
    const [overrideErr, setOverrideErr] = useState(false)
    const [, forceRefresh] = useState(0)

    useEffect(() => {
        document.title = activeTab === 'sec00' ? '/sec-00/' : '// 1998'
    }, [activeTab])

    useEffect(() => {
        const qInput = searchParams.get('input')
        if (qInput !== null) {
            setInputText(qInput)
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
                label: `${String(idx + 1).padStart(2, '0')} · ${getSelfEncodedCipherName(c.id, c.defaultParam)}`,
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

    const collectedKeys = getCollectedSectorKeys()
    const collectedKeyIds = new Set(collectedKeys.map((k) => k.id))
    const finaleOpen = isFinaleUnlocked()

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

    const handleSendToSearch = () => {
        const q = outputText.trim()
        if (!q) return
        const secretSlug = findSecretSearchMatch(q)
        if (secretSlug) {
            navigate(`/article/${secretSlug}`)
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
                <h1 className="cipher-machine-title">// 1998</h1>

                <div className="terminal-tabs">
                    <button
                        type="button"
                        className={activeTab === 'workbench' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-workbench', () => setActiveTab('workbench'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ I ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'map' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-map', () => setActiveTab('map'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ II · {collectedKeys.length}/{SECTOR_KEYS.length} ]
                    </button>
                    <button
                        type="button"
                        className={activeTab === 'sec00' ? 'retro-btn active' : 'retro-btn'}
                        onClick={withFriction('terminal-tab-sec00', () => setActiveTab('sec00'), { group: 'terminal-tabs', groupLimit: 1 })}
                    >
                        [ III · 00 {finaleOpen ? '★' : ''} ]
                    </button>
                </div>

                {activeTab === 'workbench' && (
                    <fieldset className="sec00-fieldset cipher-machine-rack">
                        <legend className="sec00-legend">0x00 · I/O</legend>

                        <textarea
                            id="terminal-input"
                            className="retro-input terminal-textarea"
                            rows={3}
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            placeholder=">"
                        />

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
                                            aria-label="↕"
                                        >
                                            {st.dir === 'decode' ? '↓' : '↑'}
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
                                            <input
                                                type="text"
                                                className="retro-input cipher-param-input"
                                                value={st.param}
                                                onChange={(e) => updateStage(idx, { param: e.target.value })}
                                                placeholder="∅"
                                                autoComplete="off"
                                            />
                                        )}
                                    </div>
                                )
                            })}
                        </div>

                        <div className="terminal-btn-row cipher-machine-actions">
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={withFriction('terminal-add-stage', addStage, { group: 'terminal-actions', groupLimit: 1, maxClicks: 4 })}
                                disabled={stages.length >= 3}
                            >
                                [ + ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={removeStage}
                                disabled={stages.length <= 1}
                            >
                                [ − ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={withFriction('terminal-clear', () => setInputText(''), { group: 'terminal-actions', groupLimit: 1, maxClicks: 10 })}
                            >
                                [ ∅ ]
                            </button>
                            <div className={`resonance-meter resonance-lv-${resonance}`} aria-label={`${resonance}/5`}>
                                {[1, 2, 3, 4, 5].map((n) => (
                                    <span key={n} className={n <= resonance ? 'res-bar on' : 'res-bar'}>
                                        {n <= resonance ? '▮' : '▯'}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <textarea
                            id="terminal-output"
                            className="retro-input terminal-textarea terminal-output"
                            rows={3}
                            readOnly
                            value={outputText}
                            placeholder="…"
                        />

                        <div className="terminal-btn-row cipher-output-actions">
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={handleSendToSearch}
                                disabled={!outputText.trim()}
                                aria-label="⌕"
                            >
                                [ ⌕ ]
                            </button>
                            <button
                                type="button"
                                className="retro-btn"
                                onClick={handleCopyOutput}
                                disabled={!outputText}
                                aria-label="⎘"
                            >
                                {copied ? '[ ✓ ]' : '[ ⎘ ]'}
                            </button>
                        </div>
                    </fieldset>
                )}

                {activeTab === 'map' && (
                    <fieldset className="sec00-fieldset">
                        <legend className="sec00-legend">
                            {collectedKeys.length} / {SECTOR_KEYS.length}
                        </legend>
                        <div className="sector-keys-grid">
                            {SECTOR_KEYS.map((sk) => {
                                const has = collectedKeyIds.has(sk.id)
                                return (
                                    <div key={sk.id} className={has ? 'sector-key-card unlocked' : 'sector-key-card'}>
                                        <div className="sector-key-head">
                                            <strong>{sk.id}</strong>
                                        </div>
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
                            <legend className="sec00-legend">/sec-00/</legend>
                            <p className="cipher-machine-count">
                                <b>{collectedKeys.length} / {SECTOR_KEYS.length}</b>
                            </p>
                            <form className="decryptor-inline-form" onSubmit={handleOverride}>
                                <input
                                    id="omega-input"
                                    type="text"
                                    className="retro-input decryptor-input"
                                    placeholder="…"
                                    value={overrideInput}
                                    onChange={(e) => {
                                        setOverrideInput(e.target.value)
                                        if (overrideErr) setOverrideErr(false)
                                    }}
                                />
                                <button type="submit" className="retro-btn">[ ↵ ]</button>
                                {overrideErr && <span className="decryptor-error-quiet">≠</span>}
                            </form>
                        </fieldset>
                    )
                )}
            </div>
        </main>
    )
}
