import { useEffect, useRef, useState } from 'react'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'

const DIGITS = '0123456789'
const SURREAL_CHARS = '0123456789?∞#x'

function buildRouletteFrame(target, progress) {
    const str = String(target ?? '')
    if (!str) return ''

    const isPlainNumeric = /^-?\d+$/.test(str)
    if (isPlainNumeric) {
        const negative = str.startsWith('-')
        const digits = negative ? str.slice(1) : str
        const len = Math.max(digits.length, 1)
        let out = negative ? '-' : ''
        for (let i = 0; i < digits.length; i++) {
            const settleAt = (i + 1) / len
            if (progress >= settleAt) {
                out += digits[i]
            } else {
                out += DIGITS[Math.floor(Math.random() * DIGITS.length)]
            }
        }
        return out
    }

    const len = Math.max(str.length, 1)
    let out = ''
    for (let i = 0; i < str.length; i++) {
        const ch = str[i]
        if (ch === ' ') {
            out += ch
            continue
        }
        const settleAt = (i + 1) / len
        if (progress >= settleAt) {
            out += ch
        } else {
            out += SURREAL_CHARS[Math.floor(Math.random() * SURREAL_CHARS.length)]
        }
    }
    return out
}

export function MutatingText({
    value,
    animated = false,
    duration = 420,
    className,
    title,
    as = 'span',
}) {
    const text = value == null ? '' : String(value)
    const prevValueRef = useRef(text)
    const [display, setDisplay] = useState(text)

    useEffect(() => {
        if (text === prevValueRef.current) return
        prevValueRef.current = text

        if (!animated || checkPrefersReducedMotion()) {
            setDisplay(text)
            return
        }

        const start = performance.now()
        let frameId = null

        const tick = (now) => {
            const progress = Math.min((now - start) / duration, 1)
            if (progress >= 1) {
                setDisplay(text)
                return
            }
            setDisplay(scrambleText(text, progress))
            frameId = requestAnimationFrame(tick)
        }

        frameId = requestAnimationFrame(tick)
        return () => {
            if (frameId !== null) cancelAnimationFrame(frameId)
        }
    }, [text, animated, duration])

    const Tag = as
    return (
        <Tag className={className} title={title}>
            {display}
        </Tag>
    )
}

export function RouletteNumber({
    value,
    animated = false,
    duration = 460,
    className,
}) {
    const target = value == null ? '' : String(value)
    const prevValueRef = useRef(target)
    const [display, setDisplay] = useState(target)
    const [spinning, setSpinning] = useState(false)

    useEffect(() => {
        if (target === prevValueRef.current) return
        prevValueRef.current = target

        if (!animated || checkPrefersReducedMotion()) {
            setDisplay(target)
            setSpinning(false)
            return
        }

        const start = performance.now()
        let lastStep = 0
        let frameId = null
        setSpinning(true)

        const tick = (now) => {
            const elapsed = now - start
            const progress = Math.min(elapsed / duration, 1)
            if (progress >= 1) {
                setDisplay(target)
                setSpinning(false)
                return
            }
            if (now - lastStep >= 40) {
                lastStep = now
                setDisplay(buildRouletteFrame(target, progress))
            }
            frameId = requestAnimationFrame(tick)
        }

        frameId = requestAnimationFrame(tick)
        return () => {
            if (frameId !== null) cancelAnimationFrame(frameId)
            setSpinning(false)
        }
    }, [target, animated, duration])

    const cls = [className, 'roulette-num', spinning ? 'roulette-spinning' : '']
        .filter(Boolean)
        .join(' ')

    return <span className={cls}>{display}</span>
}
