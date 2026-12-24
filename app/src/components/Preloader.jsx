import { useState, useEffect, useMemo } from 'react'
import { wikiTitleVariants } from '../data/fun.js'
import { pick } from '../utils/random.js'

export default function Preloader() {
    const [hidden, setHidden] = useState(false)
    const label = useMemo(() => pick(wikiTitleVariants), [])

    useEffect(() => {
        const hide = setTimeout(() => setHidden(true), 450)
        const fallback = setTimeout(() => setHidden(true), 1400)
        return () => {
            clearTimeout(hide)
            clearTimeout(fallback)
        }
    }, [])

    return (
        <div id="preloader" className={hidden ? 'preloader preloader-hidden' : 'preloader'}>
            <div className="preloader-box">
                <div className="preloader-text">{label}</div>
                <div className="preloader-sub">HTTP/1.0 200 OK · Apache/1.2.6</div>
            </div>
        </div>
    )
}
