import { useEffect, useState } from 'react'
import { scrambleText, flickerChars, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { AMBIENT_FLICKER_MS } from '../utils/mutation.js'

export default function CipherText({ text, duration = 420, ambientFlicker = false }) {
    const [display, setDisplay] = useState(text)

    useEffect(() => {
        if (!text) {
            setDisplay('')
            return
        }

        if (checkPrefersReducedMotion()) {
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
    }, [text, duration])

    useEffect(() => {
        if (!ambientFlicker || !text || checkPrefersReducedMotion()) return

        let resetTimer = null
        const interval = setInterval(() => {
            if (Math.random() < 0.35) {
                setDisplay(flickerChars(text, 2))
                resetTimer = setTimeout(() => {
                    setDisplay(text)
                }, 140)
            }
        }, AMBIENT_FLICKER_MS)

        return () => {
            clearInterval(interval)
            if (resetTimer) clearTimeout(resetTimer)
        }
    }, [text, ambientFlicker])

    return <>{display}</>
}
