import { useState } from 'react'
import WikiLink from './WikiLink.jsx'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { isArticleUnlocked, getClearArchiveMode } from '../data/argNetwork.js'

function RedactedBar({ segment }) {
    const [showHint, setShowHint] = useState(false)
    const clearMode = getClearArchiveMode()

    // Постійно невідомий (невиправний) фрагмент — суцільна чорна смуга
    const isPermanent =
        segment.permanent === true ||
        segment.r === null ||
        segment.r === undefined ||
        (!segment.keySlug && !clearMode)

    const barLen = segment.len || (typeof segment.r === 'string' ? Math.max(4, Math.min(18, Math.round(segment.r.length * 0.65))) : 8)
    const solidBlocks = '█'.repeat(barLen)

    if (isPermanent) {
        return (
            <span
                className="redacted-bar permanent"
                title="Вилучено з архівного оригіналу"
                aria-label="Вилучений фрагмент тексту"
            >
                {solidBlocks}
            </span>
        )
    }

    const unlocked = clearMode || (segment.keySlug ? isArticleUnlocked(segment.keySlug) : false)

    if (unlocked && typeof segment.r === 'string') {
        return (
            <span
                className="redacted-bar unlocked"
                title="Фрагмент відновлено з пов'язаної ревізії"
            >
                {segment.r}
            </span>
        )
    }

    return (
        <span
            role="button"
            tabIndex={0}
            className="redacted-bar locked"
            title={showHint ? "Вилучено · ключ у пов'язаній ревізії" : 'Вилучено'}
            aria-label="Вилучений фрагмент тексту. Потребує ключа пов'язаної ревізії"
            onClick={() => setShowHint((v) => !v)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setShowHint((v) => !v)
                }
            }}
        >
            {solidBlocks}
            {showHint && (
                <span className="redacted-inline-note"> [ключ у пов&apos;язаній ревізії]</span>
            )}
        </span>
    )
}

function CipherInline({ decoded, cipher }) {
    const [text, setText] = useState(cipher)
    const [decodedState, setDecodedState] = useState(false)

    const reveal = () => {
        if (decodedState) return
        setDecodedState(true)
        if (checkPrefersReducedMotion()) {
            setText(decoded)
            return
        }
        const start = performance.now()
        const duration = 360
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1)
            if (p >= 1) {
                setText(decoded)
                return
            }
            setText(scrambleText(decoded, p))
            requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
    }

    const reset = () => {
        setDecodedState(false)
        setText(cipher)
    }

    return (
        <span
            role="button"
            tabIndex={0}
            className={decodedState ? 'cipher-inline decoded' : 'cipher-inline'}
            title={decodedState ? 'Натисніть, щоб знову зашифрувати' : 'Наведіть або натисніть для дешифрування'}
            onMouseEnter={reveal}
            onClick={() => (decodedState ? reset() : reveal())}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    decodedState ? reset() : reveal()
                }
            }}
        >
            {text}
        </span>
    )
}

// Рендерить абзац із сегментів:
// string — звичайний текст
// { l: "текст" } — «червоний лінк»
// { l: "текст", to: "slug" } — внутрішній лінк
// { r: "текст" | null, len?: number, keySlug?: string, permanent?: boolean } — суцільна чорна смуга цензури
// { c: "розшифровано", cipher: "0x..." } — інтерактивний шифр
export default function RichText({ segments }) {
    if (!Array.isArray(segments)) return null
    return segments.map((segment, i) => {
        if (typeof segment === 'string') return segment
        if (!segment || typeof segment !== 'object') return null
        if ('r' in segment) {
            return <RedactedBar key={i} segment={segment} />
        }
        if (typeof segment.c === 'string' && typeof segment.cipher === 'string') {
            return <CipherInline key={i} decoded={segment.c} cipher={segment.cipher} />
        }
        return <WikiLink key={i} to={segment.to}>{segment.l}</WikiLink>
    })
}
