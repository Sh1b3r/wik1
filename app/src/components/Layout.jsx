import { useEffect, useRef } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import Header from './Header.jsx'
import Footer from './Footer.jsx'

const KONAMI_SEQUENCE = [
    'ArrowUp', 'ArrowUp',
    'ArrowDown', 'ArrowDown',
    'ArrowLeft', 'ArrowRight',
    'ArrowLeft', 'ArrowRight',
    'b', 'a',
]

export default function Layout() {
    const navigate = useNavigate()
    const bufferRef = useRef([])

    useEffect(() => {
        const onKeyDown = (e) => {
            const tag = e.target?.tagName?.toLowerCase()
            if (tag === 'input' || tag === 'textarea') return
            const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
            const next = [...bufferRef.current, key].slice(-KONAMI_SEQUENCE.length)
            bufferRef.current = next
            const matched = KONAMI_SEQUENCE.every((expected, idx) => next[idx] === expected)
            if (matched) {
                bufferRef.current = []
                navigate('/article/entry-1986-inf')
            }
        }

        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [navigate])

    return (
        <>
            <Header />
            <Outlet />
            <Footer />
        </>
    )
}
