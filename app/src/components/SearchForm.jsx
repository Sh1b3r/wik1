import { useState, useMemo, useRef, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { searchArticles, findSecretSearchMatch, getCategoryMeta } from '../data/catalog.js'
import { searchPlaceholders } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { pickDriftedUiText } from '../utils/localeDrift.js'
import { withFriction } from '../utils/friction.js'

export default function SearchForm({ open, onNavigate }) {
    const [query, setQuery] = useState('')
    const [error, setError] = useState('')
    const [dropdownOpen, setDropdownOpen] = useState(false)
    const navigate = useNavigate()
    const location = useLocation()
    const formRef = useRef(null)

    const placeholder = useMemo(
        () => (Math.random() < 0.3 ? pickDriftedUiText('searchPlaceholder', { driftChance: 0.85 }) : pick(searchPlaceholders)),
        [location.pathname]
    )

    const suggestions = useMemo(() => {
        const q = query.trim()
        if (q.length < 1) return []
        return searchArticles(q, { limit: 6 })
    }, [query])

    useEffect(() => {
        const onDocClick = (e) => {
            if (formRef.current && !formRef.current.contains(e.target)) {
                setDropdownOpen(false)
            }
        }
        document.addEventListener('mousedown', onDocClick)
        return () => document.removeEventListener('mousedown', onDocClick)
    }, [])

    const goToSlug = (slug) => {
        setQuery('')
        setError('')
        setDropdownOpen(false)
        if (onNavigate) onNavigate()
        navigate(`/article/${slug}`)
    }

    const FREQUENCY_TRIGGERS = ['0000 khz', '0000.00', 'частота', 'телеграф', 'frequency', 'sos']

    const submit = () => {
        const value = query.trim()
        if (!value) {
            setError('Введіть текст для пошуку!')
            return
        }

        const lowerVal = value.toLowerCase()
        if (FREQUENCY_TRIGGERS.some((kw) => lowerVal === kw || lowerVal.includes(kw))) {
            setQuery('')
            setError('')
            setDropdownOpen(false)
            if (onNavigate) onNavigate()
            navigate('/frequency')
            return
        }

        const secretSlug = findSecretSearchMatch(value)
        if (secretSlug) {
            goToSlug(secretSlug)
            return
        }

        const matches = searchArticles(value)
        if (matches.length === 1 || (matches.length > 0 && matches[0].id.toLowerCase() === value.toLowerCase())) {
            goToSlug(matches[0].slug)
            return
        }

        if (matches.length > 0) {
            const encoded = encodeURIComponent(value)
            setQuery('')
            setError('')
            setDropdownOpen(false)
            if (onNavigate) onNavigate()
            navigate(`/archive?q=${encoded}`)
            return
        }

        setError('❌ Статтю не знайдено')
    }

    const change = (e) => {
        setQuery(e.target.value)
        setDropdownOpen(true)
        if (error) setError('')
    }

    return (
        <form
            ref={formRef}
            className={open ? 'form open' : 'form'}
            id="search-form"
            onSubmit={(e) => { e.preventDefault(); submit() }}
        >
            <label htmlFor="searchInput">
                <input
                    autoComplete="off"
                    placeholder={placeholder}
                    id="searchInput"
                    type="text"
                    value={query}
                    onChange={change}
                    onFocus={() => setDropdownOpen(true)}
                />
            </label>
            <div
                className="icon"
                role="button"
                id="search-button"
                aria-label="Пошук"
                onClick={withFriction('search-submit', submit, { maxClicks: 8 })}
            >
                <svg strokeWidth="2" stroke="currentColor" viewBox="0 0 24 24" fill="none"
                    xmlns="http://www.w3.org/2000/svg" className="swap-on">
                    <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" strokeLinejoin="round"
                        strokeLinecap="round"></path>
                </svg>
                <svg className="swap-off"></svg>
            </div>
            {dropdownOpen && suggestions.length > 0 && (
                <div className="search-suggestions" role="listbox">
                    {suggestions.map((item) => {
                        const cat = getCategoryMeta(item.category)
                        return (
                            <button
                                key={item.slug}
                                type="button"
                                className="search-suggestion-item"
                                onClick={() => goToSlug(item.slug)}
                            >
                                <span className="suggestion-title">{item.id}</span>
                                {cat && <span className="suggestion-cat">{cat.code}</span>}
                            </button>
                        )
                    })}
                    <button
                        type="button"
                        className="search-suggestion-all"
                        onClick={() => {
                            const encoded = encodeURIComponent(query.trim())
                            setQuery('')
                            setDropdownOpen(false)
                            if (onNavigate) onNavigate()
                            navigate(`/archive?q=${encoded}`)
                        }}
                    >
                        Показати всі результати в архіві →
                    </button>
                </div>
            )}
            {error && <div className="search-error">{error}</div>}
        </form>
    )
}
