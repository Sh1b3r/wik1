import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
    CATEGORIES,
    HIDDEN_CATEGORY,
    ARTICLE_INDEX,
    HIDDEN_INDEX,
    searchArticles,
    getCategoryMeta,
    segmentsToSnippet,
} from '../data/catalog.js'
import {
    ENCRYPTED_ARTICLES,
    getEncryptedConfig,
    isArticleUnlocked,
    getClearArchiveMode,
} from '../data/argNetwork.js'
import { getDiscoveredArchives } from '../utils/anomaly.js'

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

    const encryptedSlugSet = useMemo(
        () => new Set(ENCRYPTED_ARTICLES.map((e) => e.slug)),
        []
    )
    const clearMode = getClearArchiveMode()

    const results = useMemo(() => {
        if (activeCat === 'encrypted') {
            return searchArticles(localQuery, { category: 'all' }).filter((item) =>
                encryptedSlugSet.has(item.slug)
            )
        }
        return searchArticles(localQuery, { category: activeCat })
    }, [localQuery, activeCat, encryptedSlugSet])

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

    const currentCatMeta = activeCat !== 'all' && activeCat !== 'encrypted'
        ? getCategoryMeta(activeCat)
        : null

    return (
        <main className="mw-content-container">
            <div className="content archive-page">
                <div className="archive-header">
                    <div>
                        <h1>Архів таємниць та аномалій</h1>
                        <p className="archive-subtitle">
                            {activeCat === 'encrypted'
                                ? `Зашифровані матеріали ARG-паутини (${ENCRYPTED_ARTICLES.length} записів) — підказки сховані в маргіналіях інших статей.`
                                : currentCatMeta
                                    ? `${currentCatMeta.code} · ${currentCatMeta.name} — ${currentCatMeta.description}`
                                    : 'Повний каталог відомих нерозгаданих явищ, артефактів, шифрів, зникнень і прикордонних свідчень.'}
                        </p>
                    </div>
                    <div className="archive-stats-box">
                        <div>Показано: <strong>{results.length}</strong> із <strong>{ARTICLE_INDEX.length}</strong></div>
                        <button
                            type="button"
                            className="archive-hidden-badge"
                            onClick={() => setShowDiscovered((v) => !v)}
                            title="Приховані сектори, виявлені під час читання"
                        >
                            {HIDDEN_CATEGORY.code}: {discoveredEntries.length} / {HIDDEN_INDEX.length}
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
                                Жодного запису ще не виявлено. Спробуйте натискати на логотип, дату в підвалі, червоні посилання або старі коди клавіш.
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
                        placeholder="Фільтр архіву за назвою, кодом, координатами або текстом..."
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
                            Усі ({ARTICLE_INDEX.length})
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={activeCat === 'encrypted'}
                            className={activeCat === 'encrypted' ? 'archive-cat-pill active' : 'archive-cat-pill'}
                            onClick={() => selectCategory('encrypted')}
                        >
                            🔒 Зашифровані ({ENCRYPTED_ARTICLES.length})
                        </button>
                        {CATEGORIES.map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                role="tab"
                                aria-selected={activeCat === cat.id}
                                className={activeCat === cat.id ? 'archive-cat-pill active' : 'archive-cat-pill'}
                                onClick={() => selectCategory(cat.id)}
                            >
                                <span className="pill-code">{cat.code}</span> {cat.name} ({cat.count})
                            </button>
                        ))}
                    </div>
                </div>

                {results.length === 0 ? (
                    <div className="archive-empty">
                        За запитом «{localQuery}» записів у цьому секторі не знайдено.
                    </div>
                ) : (
                    <div className="archive-grid">
                        {results.map((item) => {
                            const cat = getCategoryMeta(item.category)
                            const enc = getEncryptedConfig(item.slug)
                            const open = enc && (isArticleUnlocked(item.slug) || clearMode)
                            return (
                                <article key={item.slug} className={enc && !open ? 'archive-entry archive-entry-locked' : 'archive-entry'}>
                                    <div className="archive-entry-meta">
                                        <span className="archive-entry-code">{cat?.code || 'SEC'}</span>
                                        <span className="archive-entry-cat">
                                            {enc ? (open ? '[🔓 ВІДКРИТО]' : '[🔒 ЗАШИФРОВАНО]') : (cat?.name || '')}
                                        </span>
                                    </div>
                                    <Link to={`/article/${item.slug}`} className="archive-entry-title">
                                        {item.id}
                                    </Link>
                                    {item.cardName && item.cardName !== item.id && (
                                        <div className="archive-entry-raw">{item.cardName}</div>
                                    )}
                                    <p className="archive-entry-snippet">
                                        {enc && !open
                                            ? `[${enc.cipherLabel}] Введіть ключ усередині статті або розкрийте маргіналію в /terminal.`
                                            : segmentsToSnippet(item.cardDescription, 145)}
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
