import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
    getIndexEntry,
    getCategoryMeta,
    loadArticleBySlug,
    getRelatedArticles,
} from '../data/catalog.js'
import { mistakes } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { recordDiscoveredArchive } from '../utils/anomaly.js'
import RichText from '../components/RichText.jsx'
import CipherText from '../components/CipherText.jsx'
import { assetUrl } from '../utils/asset.js'

const SpeederViewer = lazy(() => import('../components/SpeederViewer.jsx'))

export default function ArticlePage() {
    const { slug } = useParams()
    const indexEntry = useMemo(() => (slug ? getIndexEntry(slug) : null), [slug])
    const [article, setArticle] = useState(null)
    const [loading, setLoading] = useState(Boolean(indexEntry))
    const notFoundText = useMemo(() => pick(mistakes), [slug])

    useEffect(() => {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0

        if (!slug || !indexEntry) {
            setArticle(null)
            setLoading(false)
            document.title = 'Вікіпедія'
            return
        }

        let cancelled = false
        setLoading(true)
        loadArticleBySlug(slug)
            .then((loaded) => {
                if (cancelled) return
                setArticle(loaded)
                setLoading(false)
                document.title = loaded ? loaded.title : 'Вікіпедія'
                if (loaded?.hidden) {
                    recordDiscoveredArchive(loaded.slug)
                }
            })
            .catch(() => {
                if (cancelled) return
                setArticle(null)
                setLoading(false)
                document.title = 'Вікіпедія'
            })

        return () => {
            cancelled = true
        }
    }, [slug, indexEntry])

    const related = useMemo(
        () => (article ? getRelatedArticles(article, 4) : []),
        [article]
    )

    const categoryMeta = useMemo(
        () => (article ? getCategoryMeta(article.category) : null),
        [article]
    )

    if (!indexEntry && !loading) {
        return (
            <div className="main-card-container">
                <div className="content">
                    <h1>{notFoundText}</h1>
                    <p>Такої статті не існує. <Link to="/">Повернутися на головну</Link> або переглянути <Link to="/archive">повний архів</Link>.</p>
                </div>
            </div>
        )
    }

    if (loading || !article) {
        return (
            <div className="main-card-container">
                <div className="content article-loading">
                    <p className="article-loading-text">Дешифрування сектора архіву…</p>
                </div>
            </div>
        )
    }

    return (
        <div className="main-card-container">
            <div className="content">
                {article.hidden ? (
                    <div className="archive-anomaly-banner">
                        [СЕКТОР ЗАКРИТОГО АРХІВУ · {categoryMeta?.code || 'SEC-██'} · {article.slug.toUpperCase()}]
                    </div>
                ) : categoryMeta && (
                    <nav className="article-breadcrumb" aria-label="Шлях у каталозі">
                        <Link to="/archive">Архів</Link>
                        <span className="breadcrumb-sep">/</span>
                        <Link to={`/archive?cat=${categoryMeta.id}`}>
                            {categoryMeta.code} · {categoryMeta.name}
                        </Link>
                    </nav>
                )}

                {article.sections.map((section, i) => {
                    const paragraphs = section.paragraphs.map((segments, j) => (
                        <p key={j}><RichText segments={segments} /></p>
                    ))

                    return (
                        <section key={i}>
                            <div>
                                {i === 0 ? (
                                    <h1><CipherText text={section.heading} ambientFlicker /></h1>
                                ) : (
                                    <h2>{section.heading}</h2>
                                )}
                                {section.image ? (
                                    <div className="encyclopedia-card-image">
                                        <div>{paragraphs}</div>
                                        <img src={assetUrl(section.image)} alt={section.imageAlt || section.heading} />
                                    </div>
                                ) : paragraphs}
                            </div>
                        </section>
                    )
                })}

                {article.slug === 'classic-space' && (
                    <div style={{ width: '100%', maxWidth: '1200px', margin: '30px auto 24px', boxSizing: 'border-box' }}>
                        <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: '#666' }}>Завантаження 3D-моделі…</div>}>
                            <SpeederViewer height="380px" />
                        </Suspense>
                    </div>
                )}

                {related.length > 0 && (
                    <section className="related-mysteries" aria-label="Пов'язані таємниці">
                        <h2>Пов'язані таємниці</h2>
                        <div className="related-mysteries-grid">
                            {related.map((item) => {
                                const relCat = getCategoryMeta(item.category)
                                return (
                                    <Link
                                        key={item.slug}
                                        to={`/article/${item.slug}`}
                                        className={item.isAnomalyLink ? 'related-card related-card-anomaly' : 'related-card'}
                                    >
                                        <span className="related-card-code">
                                            {item.isAnomalyLink ? 'SEC-██ // ANOMALY' : relCat?.code || 'SEC'}
                                        </span>
                                        <span className="related-card-title">
                                            {item.isAnomalyLink ? item.cardName : item.id}
                                        </span>
                                    </Link>
                                )
                            })}
                        </div>
                    </section>
                )}
            </div>
        </div>
    )
}
