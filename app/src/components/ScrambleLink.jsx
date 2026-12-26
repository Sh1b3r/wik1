import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { checkPrefersReducedMotion } from '../utils/anomaly.js'

const HOVER_GLYPHS = '01░▒▓█#@$%&*+=?/:;~ⰀⰂⰄⰅⰉⰍⰑⰒⰓⰕᚠᚢᚦᚨᚱᚲᛉ'

function scramblePreservingSpaces(text, revealRatio = 0) {
    if (!text) return ''
    const len = Math.max(text.length, 1)
    let out = ''
    for (let i = 0; i < text.length; i++) {
        const ch = text[i]
        if (ch === ' ' || ch === '\n') {
            out += ch
            continue
        }
        if (i / len < revealRatio) {
            out += ch
        } else {
            out += HOVER_GLYPHS[Math.floor(Math.random() * HOVER_GLYPHS.length)]
        }
    }
    return out
}

export function useHoverScramble(label, { mode = 'burst', duration = 340 } = {}) {
    const isString = typeof label === 'string' && label.length > 0
    const [display, setDisplay] = useState(label)
    const [active, setActive] = useState(false)
    const frameRef = useRef(null)
    const intervalRef = useRef(null)

    const stopTimers = useCallback(() => {
        if (frameRef.current !== null) {
            cancelAnimationFrame(frameRef.current)
            frameRef.current = null
        }
        if (intervalRef.current !== null) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
        }
    }, [])

    useEffect(() => {
        stopTimers()
        setDisplay(label)
        setActive(false)
    }, [label, stopTimers])

    useEffect(() => stopTimers, [stopTimers])

    const startScramble = useCallback(() => {
        if (!isString || checkPrefersReducedMotion()) return
        stopTimers()
        setActive(true)

        if (mode === 'sustain') {
            setDisplay(scramblePreservingSpaces(label, 0))
            intervalRef.current = setInterval(() => {
                setDisplay(scramblePreservingSpaces(label, 0))
            }, 70)
            return
        }

        const start = performance.now()
        let lastStep = 0
        setDisplay(scramblePreservingSpaces(label, 0))

        const tick = (now) => {
            const progress = Math.min((now - start) / duration, 1)
            if (progress >= 1) {
                setDisplay(label)
                setActive(false)
                frameRef.current = null
                return
            }
            if (now - lastStep >= 40) {
                lastStep = now
                setDisplay(scramblePreservingSpaces(label, progress))
            }
            frameRef.current = requestAnimationFrame(tick)
        }

        frameRef.current = requestAnimationFrame(tick)
    }, [isString, label, mode, duration, stopTimers])

    const resetScramble = useCallback(() => {
        stopTimers()
        setDisplay(label)
        setActive(false)
    }, [label, stopTimers])

    return {
        displayText: isString ? display : label,
        isScrambling: active,
        handlers: {
            onMouseEnter: startScramble,
            onMouseLeave: resetScramble,
            onFocus: startScramble,
            onBlur: resetScramble,
        },
    }
}

export default function ScrambleLink({
    to,
    href,
    mode = 'burst',
    duration = 340,
    className,
    title,
    onClick,
    children,
    ...rest
}) {
    const { displayText, isScrambling, handlers } = useHoverScramble(children, { mode, duration })
    const cls = [className, isScrambling && mode === 'sustain' ? 'scramble-link-active' : '']
        .filter(Boolean)
        .join(' ') || undefined

    if (to) {
        return (
            <Link
                to={to}
                className={cls}
                title={title}
                onClick={onClick}
                {...handlers}
                {...rest}
            >
                {displayText}
            </Link>
        )
    }

    return (
        <a
            href={href || '#/'}
            className={cls}
            title={title}
            onClick={onClick}
            {...handlers}
            {...rest}
        >
            {displayText}
        </a>
    )
}
