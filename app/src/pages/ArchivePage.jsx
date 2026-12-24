import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
    CATEGORIES,
    HIDDEN_CATEGORY,
    HIDDEN_INDEX,
    searchArticles,
    getCategoryMeta,
    segmentsToSnippet,
} from '../data/catalog.js'
import {
    getEncryptedConfig,
    isArticleUnlocked,
    getClearArchiveMode,
} from '../data/argNetwork.js'
import { encryptTextBySpec } from '../utils/ciphers.js'
import { getDiscoveredArchives } from '../utils/anomaly.js'
import {
    archiveHeadingVariants,
    randomFakeCount,
    randomSmallFakeCount,
} from '../data/fun.js'
import { pick } from '../utils/random.js'

export default function ArchivePage() {
    const [searchParams, setSearchParams] = useSearchParams()
    const activeCat = searchParams.get('cat') || 'all'
    const urlQuery = searchParams.get('q') || ''
    const [localQuery, setLocalQuery] = useState(urlQuery)
    const [showDiscovered, setShowDiscovered] = useState(false)

    useEffect(() => {
        document.title = 'Архів — Вікіпедія'
        window.scrollTo(0, 0)
    }, [])

    useEffect(() => {
        setLocalQuery(urlQuery)
    }, [urlQuery])

    const discoveredSlugs = useMemo(() => getDiscoveredArchives(), [])
    const discoveredEntries = useMemo(
        () => HIDDEN_INDEX.filter((item) => discoveredSlugs.includes(item.slug)),
        [discoveredSlugs]
    )

    const clearMode = getClearArchiveMode()

    const results = useMemo(
        () => searchArticles(localQuery, { category: activeCat }),
        [localQuery, activeCat]
    )

    const fakeStats = useMemo(() => ({
        heading: pick(archiveHeadingVariants),
        shown: randomSmallFakeCount(),
        total: randomFakeCount(),
        allPill: randomSmallFakeCount(),
        catCounts: CATEGORIES.map(() => randomSmallFakeCount()),
        hiddenDenominator: randomSmallFakeCount(),
    }), [activeCat, localQuery])

    const selectCategory = (catId) => {
        const next = new URLSearchParams(searchParams)
        if (!catId || catId === 'all') {
            next.delete('cat')
        } else {
            next.set('cat', catId)
        }
        setSearchParams(next, { replace: true })
    }

    const handleQueryChange = (e) => {
        const value = e.target.value
        setLocalQuery(value)
        const next = new URLSearchParams(searchParams)
        if (value.trim()) {
            next.set('q', value)
        } else {
            next.delete('q')
        }
        setSearchParams(next, { replace: true })
    }

    const currentCatMeta = activeCat !== 'all' ? getCategoryMeta(activeCat) : null

    return (
        <main className="mw-content-container">
            <div className="content archive-page">
                <div className="archive-header">
                    <div>
                        <h1 title="Архів таємниць та аномалій">{fakeStats.heading}</h1>
                        <p className="archive-subtitle">
                            {currentCatMeta
                                ? `${currentCatMeta.code} · ${currentCatMeta.name} — ${currentCatMeta.description}`
                                : 'Повний каталог відомих нерозгаданих явищ, артефактів, шифрів, зникнень і прикордонних свідчень.'}
                        </p>
                    </div>
                    <div className="archive-stats-box">
                        <div>Показано: <strong>{fakeStats.shown}</strong> із <strong>{fakeStats.total}</strong></div>
                        <button
                            type="button"
                            className="archive-hidden-badge"
                            onClick={() => setShowDiscovered((v) => !v)}
                            title="Приховані сектори"
                        >
                            {HIDDEN_CATEGORY.code}: {discoveredEntries.length} / {fakeStats.hiddenDenominator}
                        </button>
                    </div>
                </div>

                {showDiscovered && (
                    <div className="archive-discovered-panel">
                        <div className="archive-discovered-title">
                            Закритий сектор ({HIDDEN_CATEGORY.code}) — виявлені записи:
                        </div>
                        {discoveredEntries.length === 0 ? (
                            <p className="archive-discovered-empty">
                                Жодного запису ще не виявлено.
                            </p>
                        ) : (
                            <div className="archive-discovered-list">
                                {discoveredEntries.map((item) => (
                                    <Link key={item.slug} to={`/article/${item.slug}`} className="archive-discovered-link">
                                        {item.title}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                <div className="archive-controls">
                    <input
                        type="text"
                        className="archive-filter-input retro-input"
                        placeholder="Фільтр архіву..."
                        value={localQuery}
                        onChange={handleQueryChange}
                    />
                    <div className="archive-categories" role="tablist" aria-label="Категорії архіву">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeCat === 'all'}
                            className={activeCat === 'all' ? 'archive-cat-pill active' : 'archive-cat-pill'}
                            onClick={() => selectCategory('all')}
                        >
                            Усі ({fakeStats.allPill})
                        </button>
                        {CATEGORIES.map((cat, idx) => (
                            <button
                                key={cat.id}
                                type="button"
                                role="tab"
                                aria-selected={activeCat === cat.id}
                                className={activeCat === cat.id ? 'archive-cat-pill active' : 'archive-cat-pill'}
                                onClick={() => selectCategory(cat.id)}
                            >
                                <span className="pill-code">{cat.code}</span> {cat.name} ({fakeStats.catCounts[idx]})
                            </button>
                        ))}
                    </div>
                </div>

                {results.length === 0 ? (
                    <div className="archive-empty">
                        За запитом «{localQuery}» записів не знайдено.
                    </div>
                ) : (
                    <div className="archive-grid">
                        {results.map((item) => {
                            const cat = getCategoryMeta(item.category)
                            const enc = getEncryptedConfig(item.slug)
                            const locked = Boolean(enc) && !isArticleUnlocked(item.slug) && !clearMode
                            const rawSnippet = segmentsToSnippet(item.cardDescription, 145)
                            const shownSnippet = locked
                                ? encryptTextBySpec(rawSnippet, enc.cipherType, enc.cipherParam)
                                : rawSnippet

                            return (
                                <article key={item.slug} className="archive-entry">
                                    <div className="archive-entry-meta">
                                        <span className="archive-entry-code">{cat?.code || 'SEC'}</span>
                                        <span className="archive-entry-cat">{cat?.name || ''}</span>
                                    </div>
                                    <Link to={`/article/${item.slug}`} className="archive-entry-title">
                                        {item.id}
                                    </Link>
                                    {item.cardName && item.cardName !== item.id && (
                                        <div className="archive-entry-raw">{item.cardName}</div>
                                    )}
                                    <p className={locked ? 'archive-entry-snippet encrypted-body-text' : 'archive-entry-snippet'}>
                                        {shownSnippet}
                                    </p>
                                </article>
                            )
                        })}
                    </div>
                )}
            </div>
        </main>
    )
}
