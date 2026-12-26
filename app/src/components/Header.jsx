import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import SearchForm from './SearchForm.jsx'
import { ARTICLE_INDEX, HIDDEN_INDEX } from '../data/catalog.js'
import {
    headerTaglines,
    wikiTitleVariants,
    navVariants,
    randomSmallFakeCount,
} from '../data/fun.js'
import { shouldTriggerAnomaly } from '../utils/anomaly.js'
import { pick } from '../utils/random.js'

export default function Header() {
    const [searchOpen, setSearchOpen] = useState(false)
    const [secretClicks, setSecretClicks] = useState(0)
    const navigate = useNavigate()
    const location = useLocation()

    const bogus = useMemo(() => ({
        title: pick(wikiTitleVariants),
        tagline: pick(headerTaglines),
        archiveCount: randomSmallFakeCount(),
        homeLabel: pick(navVariants.home),
        decryptorLabel: pick(navVariants.decryptor),
        randomLabel: pick(navVariants.random),
    }), [location.pathname])

    const goRandom = () => {
        if (shouldTriggerAnomaly(0.05) && HIDDEN_INDEX.length > 0) {
            const secret = pick(HIDDEN_INDEX)
            navigate(`/article/${secret.slug}`)
            return
        }
        const article = pick(ARTICLE_INDEX)
        navigate(`/article/${article.slug}`)
    }

    const handleLogoClick = () => {
        const next = secretClicks + 1
        if (next >= 5) {
            setSecretClicks(0)
            navigate('/article/entry--0.00')
            return
        }
        setSecretClicks(next)
    }

    return (
        <header>
            <div className="header-brand" onClick={handleLogoClick} style={{ cursor: 'pointer', userSelect: 'none' }} title="Вікіпедія">
                <h1>{bogus.title}</h1>
                <span className="header-tagline">{bogus.tagline}</span>
            </div>
            <button
                type="button"
                className="mobile-search-toggle"
                id="mobileSearchToggle"
                aria-label="Пошук"
                onClick={() => setSearchOpen((open) => !open)}
            >
                <svg strokeWidth="2" stroke="currentColor" viewBox="0 0 24 24" fill="none"
                    xmlns="http://www.w3.org/2000/svg">
                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinejoin="round"
                        strokeLinecap="round"></path>
                </svg>
            </button>
            <SearchForm open={searchOpen} onNavigate={() => setSearchOpen(false)} />
            <nav className="header-nav">
                <Link to="/" title="Головна сторінка">{bogus.homeLabel}</Link>
                <span className="retro-pipe">|</span>
                <Link to="/archive" title="Усі статті">Усі статті ({bogus.archiveCount})</Link>
                <span className="retro-pipe">|</span>
                <Link to="/terminal" title="Дешифратор">{bogus.decryptorLabel}</Link>
                <span className="retro-pipe">|</span>
                <a href="#/" id="random" title="Випадкова стаття" onClick={(e) => { e.preventDefault(); goRandom() }}>{bogus.randomLabel}</a>
            </nav>
        </header>
    )
}
