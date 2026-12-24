import { useEffect, useState } from 'react'
import { scrambleText } from '../utils/anomaly.js'

export default function CipherText({ text, duration = 420 }) {
    const [display, setDisplay] = useState(text)

    useEffect(() => {
        if (!text) {
            setDisplay('')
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

    return <>{display}</>
}
