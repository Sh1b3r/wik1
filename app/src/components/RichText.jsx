import { useState } from 'react'
import WikiLink from './WikiLink.jsx'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'

function RedactedText({ text }) {
    const [revealed, setRevealed] = useState(false)

    return (
        <span
            role="button"
            tabIndex={0}
            className={revealed ? 'redacted-block revealed' : 'redacted-block'}
            title={revealed ? 'Натисніть, щоб знову приховати' : 'ДАНІ ВИЛУЧЕНО — наведіть або натисніть'}
            aria-label={revealed ? text : 'Прихований фрагмент. Натисніть, щоб відкрити'}
            onClick={() => setRevealed((v) => !v)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setRevealed((v) => !v)
                }
            }}
        >
            <span className="redacted-inner">{revealed ? text : '[ДАНІ ВИЛУЧЕНО]'}</span>
            {!revealed && <span className="redacted-hover-peek" aria-hidden="true">{text}</span>}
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
// { r: "текст" } — прихований блок [ДАНІ ВИЛУЧЕНО]
// { c: "розшифровано", cipher: "0x..." } — інтерактивний шифр
export default function RichText({ segments }) {
    if (!Array.isArray(segments)) return null
    return segments.map((segment, i) => {
        if (typeof segment === 'string') return segment
        if (!segment || typeof segment !== 'object') return null
        if (typeof segment.r === 'string') {
            return <RedactedText key={i} text={segment.r} />
        }
        if (typeof segment.c === 'string' && typeof segment.cipher === 'string') {
            return <CipherInline key={i} decoded={segment.c} cipher={segment.cipher} />
        }
        return <WikiLink key={i} to={segment.to}>{segment.l}</WikiLink>
    })
}
