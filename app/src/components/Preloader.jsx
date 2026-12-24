import { useState, useEffect } from 'react'

export default function Preloader() {
    const [hidden, setHidden] = useState(false)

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
                <div className="preloader-text">З&apos;єднання з дзеркалом Вікіпедії (1998)...</div>
                <div className="preloader-sub">HTTP/1.0 200 OK · Apache/1.2.6</div>
            </div>
        </div>
    )
}
