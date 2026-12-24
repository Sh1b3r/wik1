import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SearchForm from './SearchForm.jsx'
import { articles } from '../data/articles.js'
import { extraArticles, hiddenArticles } from '../data/extraArticles.js'
import { shouldTriggerAnomaly } from '../utils/anomaly.js'

export default function Header() {
    const [searchOpen, setSearchOpen] = useState(false)
    const [secretClicks, setSecretClicks] = useState(0)
    const navigate = useNavigate()

    const goRandom = () => {
        if (shouldTriggerAnomaly(0.05) && hiddenArticles.length > 0) {
            navigate(`/article/${hiddenArticles[0].slug}`)
            return
        }
        const pool = [...articles, ...extraArticles]
        const article = pool[Math.floor(Math.random() * pool.length)]
        navigate(`/article/${article.slug}`)
    }

    const handleLogoClick = () => {
        const next = secretClicks + 1
        if (next >= 5) {
            setSecretClicks(0)
            navigate('/article/archive-000')
            return
        }
        setSecretClicks(next)
    }

    return (
        <header>
            <h1 onClick={handleLogoClick} style={{ cursor: 'pointer' }} title="Вікіпедія">Вікіпедія</h1>
            <button
                type="button"
                className="mobile-search-toggle"
                id="mobileSearchToggle"
                aria-label="Пошук"
                onClick={() => setSearchOpen(open => !open)}
            >
                <svg strokeWidth="2" stroke="currentColor" viewBox="0 0 24 24" fill="none"
                    xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinejoin="round"
                        strokeLinecap="round"></path>
                </svg>
            </button>
            <SearchForm open={searchOpen} />
            <nav className="header-nav">
                <Link to="/">Головна сторінка</Link>
                <a href="#/" id="random" onClick={(e) => { e.preventDefault(); goRandom() }}>Випадкова стаття</a>
            </nav>
        </header>
    )
}
