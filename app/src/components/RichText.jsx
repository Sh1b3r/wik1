import { useMemo, useState } from 'react'
import WikiLink from './WikiLink.jsx'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { encryptTextBySpec } from '../utils/ciphers.js'
import { isArticleUnlocked, getClearArchiveMode } from '../data/argNetwork.js'

const STAGE1_CIPHERS = ['base64', 'base32', 'atbash', 'reverse', 'hex', 'morse']
const STAGE2_CIPHERS = ['polybius', 'bacon', 'a1z26', 'braille', 'caesar', 'glagolitic']

function hashStr(str) {
    let h = 2166136261 >>> 0
    const s = String(str || '')
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h >>> 0
}

function RedactedBar({ segment }) {
    const [showHint, setShowHint] = useState(false)
    const clearMode = getClearArchiveMode()

    // Постійно невідомий фрагмент — суцільна чорна смуга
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
                title="████"
                aria-label="████"
            >
                {solidBlocks}
            </span>
        )
    }

    const unlocked = clearMode || (segment.keySlug ? isArticleUnlocked(segment.keySlug) : false)

    if (unlocked && typeof segment.r === 'string') {
        return (
            <span className="redacted-bar unlocked">
                {segment.r}
            </span>
        )
    }

    return (
        <span
            role="button"
            tabIndex={0}
            className="redacted-bar locked"
            title="████"
            aria-label="████"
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
                <span className="redacted-inline-note"> [ … ]</span>
            )}
        </span>
    )
}

function CipherInline({ decoded, cipher }) {
    const stages = useMemo(() => {
        const h = hashStr(`${decoded}|${cipher}`)
        const c1 = STAGE1_CIPHERS[h % STAGE1_CIPHERS.length]
        const c2 = STAGE2_CIPHERS[(h >>> 4) % STAGE2_CIPHERS.length]
        let s1 = encryptTextBySpec(decoded, c1, c1 === 'caesar' ? 5 : null)
        if (s1 === cipher || !s1) s1 = encryptTextBySpec(decoded, 'reverse', null)
        let s2 = encryptTextBySpec(decoded, c2, c2 === 'caesar' ? 7 : null)
        if (s2 === s1 || s2 === cipher || !s2) s2 = encryptTextBySpec(decoded, 'glagolitic', null)
        return [cipher, s1, s2, decoded]
    }, [decoded, cipher])

    const [stageIdx, setStageIdx] = useState(0)
    const [displayText, setDisplayText] = useState(cipher)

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

    const cycleNext = () => {
        const nextIdx = (stageIdx + 1) % stages.length
        setStageIdx(nextIdx)
        animateTo(stages[nextIdx])
    }

    const isResolved = stageIdx === stages.length - 1
    const totalEncoded = stages.length - 1
    const pips = isResolved
        ? ''
        : '●'.repeat(stageIdx + 1) + '○'.repeat(Math.max(0, totalEncoded - (stageIdx + 1)))

    return (
        <span
            role="button"
            tabIndex={0}
            className={isResolved ? 'cipher-chip resolved' : 'cipher-chip'}
            title="•••"
            onClick={cycleNext}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    cycleNext()
                }
            }}
        >
            <span>{displayText}</span>
            {pips && <span className="chip-pips" aria-hidden="true">{pips}</span>}
        </span>
    )
}

// Рендерить абзац із сегментів:
// string — звичайний текст
// { l: "текст" } — «червоний лінк»
// { l: "текст", to: "slug" } — внутрішній лінк
// { r: "текст" | null, len?: number, keySlug?: string, permanent?: boolean } — суцільна чорна смуга цензури
// { c: "розшифровано", cipher: "0x..." } — циклічний фрагмент шифротексту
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
