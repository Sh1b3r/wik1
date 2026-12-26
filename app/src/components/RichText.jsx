import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import WikiLink from './WikiLink.jsx'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { playUnlockRelaySound } from '../utils/radioSynth.js'
import { getIndexEntry } from '../data/catalog.js'
import {
    isArticleUnlocked,
    tryUnlockArticle,
    getClearArchiveMode,
} from '../data/argNetwork.js'

const INLINE_CHIPS_STORAGE_KEY = 'wiki_arg_inline_chips_v1'

function loadSolvedInlineChips() {
    if (typeof window === 'undefined') return {}
    try {
        const raw = window.localStorage.getItem(INLINE_CHIPS_STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : {}
        return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
        return {}
    }
}

function saveSolvedInlineChip(cipher) {
    if (typeof window === 'undefined' || !cipher) return
    try {
        const all = loadSolvedInlineChips()
        all[cipher] = 1
        window.localStorage.setItem(INLINE_CHIPS_STORAGE_KEY, JSON.stringify(all))
    } catch {
        // ignore storage failures
    }
}

function normalizeMatch(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9а-яіїєґ]+/g, '')
        .trim()
}

function RedactedBar({ segment, unlockVersion = 0, onRedactionUnlock }) {
    const [popoverOpen, setPopoverOpen] = useState(false)
    const [guess, setGuess] = useState('')
    const [mismatch, setMismatch] = useState(false)
    const [localUnlocked, setLocalUnlocked] = useState(false)
    const clearMode = getClearArchiveMode()

    useEffect(() => {
        setPopoverOpen(false)
        setGuess('')
        setMismatch(false)
        setLocalUnlocked(false)
    }, [segment?.keySlug, segment?.r])

    // Постійно невідомий фрагмент — суцільна чорна смуга
    const isPermanent =
        segment.permanent === true ||
        segment.r === null ||
        segment.r === undefined ||
        (!segment.keySlug && !clearMode)

    const barLen = segment.len || (typeof segment.r === 'string'
        ? Math.max(4, Math.min(18, Math.round(segment.r.length * 0.65)))
        : 8)
    const solidBlocks = '█'.repeat(barLen)

    if (isPermanent) {
        return (
            <span className="redacted-wrap">
                <span
                    role="button"
                    tabIndex={0}
                    className="redacted-bar permanent"
                    title="Вилучено безповоротно"
                    aria-label="Вилучено безповоротно"
                    onClick={() => setPopoverOpen((v) => !v)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            setPopoverOpen((v) => !v)
                        }
                    }}
                >
                    {solidBlocks}
                </span>
                {popoverOpen && (
                    <span className="redacted-inline-note"> [ вилучено безповоротно ]</span>
                )}
            </span>
        )
    }

    // eslint-disable-next-line no-unused-vars
    const _sync = unlockVersion
    const unlocked = clearMode || localUnlocked || (segment.keySlug ? isArticleUnlocked(segment.keySlug) : false)

    if (unlocked && typeof segment.r === 'string') {
        return (
            <span className="redacted-bar unlocked">
                {segment.r}
            </span>
        )
    }

    const sourceEntry = segment.keySlug ? getIndexEntry(segment.keySlug) : null
    const sourceTitle = sourceEntry ? sourceEntry.id : segment.keySlug

    const handleSubmit = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (!segment.keySlug) return
        const res = tryUnlockArticle(segment.keySlug, guess)
        if (!res.ok) {
            setMismatch(true)
            return
        }
        setMismatch(false)
        setLocalUnlocked(true)
        setPopoverOpen(false)
        setGuess('')
        playUnlockRelaySound()
        if (onRedactionUnlock) onRedactionUnlock(res)
    }

    return (
        <span className="redacted-wrap">
            <span
                role="button"
                tabIndex={0}
                className="redacted-bar locked"
                title="Натисніть, щоб відкрити через ключ із пов'язаної статті"
                aria-label="Вилучений фрагмент із ключем"
                onClick={() => setPopoverOpen((v) => !v)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setPopoverOpen((v) => !v)
                    }
                }}
            >
                {solidBlocks}
            </span>
            {popoverOpen && (
                <span
                    className="redacted-inline-popover"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Link
                        to={`/article/${segment.keySlug}`}
                        className="redacted-source-link"
                        title="Відкрити статтю, чий ключ розкриває цей фрагмент"
                    >
                        [ ↗ {sourceTitle} ]
                    </Link>
                    <form className="redacted-inline-form" onSubmit={handleSubmit}>
                        <input
                            type="text"
                            className="retro-input redacted-inline-input"
                            placeholder="Ключ із тієї статті…"
                            value={guess}
                            onChange={(e) => {
                                setGuess(e.target.value)
                                if (mismatch) setMismatch(false)
                            }}
                            autoComplete="off"
                        />
                        <button type="submit" className="retro-btn redacted-inline-btn">[ ↵ ]</button>
                        {mismatch && <span className="redacted-inline-err" title="Не збігається">✕</span>}
                    </form>
                </span>
            )}
        </span>
    )
}

function CipherInline({ decoded, cipher }) {
    const [solved, setSolved] = useState(() => Boolean(loadSolvedInlineChips()[cipher]))
    const [popoverOpen, setPopoverOpen] = useState(false)
    const [guess, setGuess] = useState('')
    const [mismatch, setMismatch] = useState(false)
    const [displayText, setDisplayText] = useState(() =>
        loadSolvedInlineChips()[cipher] ? decoded : cipher
    )

    useEffect(() => {
        const isAlreadySolved = Boolean(loadSolvedInlineChips()[cipher])
        setSolved(isAlreadySolved)
        setPopoverOpen(false)
        setGuess('')
        setMismatch(false)
        setDisplayText(isAlreadySolved ? decoded : cipher)
    }, [cipher, decoded])

    const animateTo = (target) => {
        if (checkPrefersReducedMotion()) {
            setDisplayText(target)
            return
        }
        const start = performance.now()
        const duration = 300
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1)
            if (p >= 1) {
                setDisplayText(target)
                return
            }
            setDisplayText(scrambleText(target, p))
            requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        e.stopPropagation()
        const normGuess = normalizeMatch(guess)
        const normTarget = normalizeMatch(decoded)
        if (!normGuess || normGuess !== normTarget) {
            setMismatch(true)
            return
        }
        setMismatch(false)
        setSolved(true)
        setPopoverOpen(false)
        setGuess('')
        saveSolvedInlineChip(cipher)
        playUnlockRelaySound()
        animateTo(decoded)
    }

    if (solved) {
        return (
            <span className="cipher-chip resolved" title={cipher}>
                <span>{displayText}</span>
            </span>
        )
    }

    return (
        <span className="cipher-inline-wrap">
            <span
                role="button"
                tabIndex={0}
                className="cipher-chip"
                title="Натисніть, щоб розшифрувати блок"
                onClick={() => setPopoverOpen((v) => !v)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setPopoverOpen((v) => !v)
                    }
                }}
            >
                <span>{displayText}</span>
            </span>
            {popoverOpen && (
                <span
                    className="cipher-inline-popover"
                    onClick={(e) => e.stopPropagation()}
                >
                    <Link
                        to={`/terminal?input=${encodeURIComponent(cipher)}`}
                        className="chip-send-link"
                        title="Відкрити у Дешифраторі"
                    >
                        [ ⧉ Дешифратор ]
                    </Link>
                    <form className="cipher-inline-form" onSubmit={handleSubmit}>
                        <input
                            type="text"
                            className="retro-input cipher-inline-input"
                            placeholder="Розшифрований текст…"
                            value={guess}
                            onChange={(e) => {
                                setGuess(e.target.value)
                                if (mismatch) setMismatch(false)
                            }}
                            autoComplete="off"
                        />
                        <button type="submit" className="retro-btn cipher-inline-btn">[ ↵ ]</button>
                        {mismatch && <span className="redacted-inline-err" title="Не збігається">✕</span>}
                    </form>
                </span>
            )}
        </span>
    )
}

// Рендерить абзац із сегментів:
// string — звичайний текст
// { l: "текст" } — «червоний лінк»
// { l: "текст", to: "slug" } — внутрішній лінк
// { r: "текст" | null, len?: number, keySlug?: string, permanent?: boolean } — суцільна чорна смуга цензури
// { c: "розшифровано", cipher: "VkVKT1Ig...", ct?: "...", cp?: ... } — інлайн-блок шифротексту
export default function RichText({ segments, unlockVersion = 0, onRedactionUnlock }) {
    if (!Array.isArray(segments)) return null
    return segments.map((segment, i) => {
        if (typeof segment === 'string') return segment
        if (!segment || typeof segment !== 'object') return null
        if ('r' in segment) {
            return (
                <RedactedBar
                    key={i}
                    segment={segment}
                    unlockVersion={unlockVersion}
                    onRedactionUnlock={onRedactionUnlock}
                />
            )
        }
        if (typeof segment.c === 'string' && typeof segment.cipher === 'string') {
            return <CipherInline key={i} decoded={segment.c} cipher={segment.cipher} />
        }
        return <WikiLink key={i} to={segment.to}>{segment.l}</WikiLink>
    })
}
