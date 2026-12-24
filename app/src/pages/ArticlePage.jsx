import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
    getIndexEntry,
    getCategoryMeta,
    loadArticleBySlug,
    getRelatedArticles,
} from '../data/catalog.js'
import {
    getEncryptedConfig,
    getCluesHostedInArticle,
    isArticleUnlocked,
    getClearArchiveMode,
} from '../data/argNetwork.js'
import { encryptSegments, encryptTextBySpec } from '../utils/ciphers.js'
import { mistakes } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { recordDiscoveredArchive } from '../utils/anomaly.js'
import RichText from '../components/RichText.jsx'
import CipherText from '../components/CipherText.jsx'
import DecryptorBox from '../components/DecryptorBox.jsx'
import ClueMarginalia from '../components/ClueMarginalia.jsx'
import { assetUrl } from '../utils/asset.js'

const SpeederViewer = lazy(() => import('../components/SpeederViewer.jsx'))

export default function ArticlePage() {
    const { slug } = useParams()
    const indexEntry = useMemo(() => (slug ? getIndexEntry(slug) : null), [slug])
    const [article, setArticle] = useState(null)
    const [loading, setLoading] = useState(Boolean(indexEntry))
    const [unlockVersion, setUnlockVersion] = useState(0)
    const [showCipherRaw, setShowCipherRaw] = useState(false)
    const [rewardToast, setRewardToast] = useState(null)
    const notFoundText = useMemo(() => pick(mistakes), [slug])

    useEffect(() => {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
        setShowCipherRaw(false)
        setRewardToast(null)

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

    const encryptedConfig = useMemo(() => (slug ? getEncryptedConfig(slug) : null), [slug])
    const isUnlocked = useMemo(() => {
        if (!encryptedConfig) return true
        return isArticleUnlocked(encryptedConfig.slug) || getClearArchiveMode()
    }, [encryptedConfig, unlockVersion])

    const cluesHosted = useMemo(
        () => (slug ? getCluesHostedInArticle(slug) : []),
        [slug]
    )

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
                    <p>Такої статті не існує. <Link to="/">Повернутися на головну</Link> або переглянути <Link to="/archive">архів</Link>.</p>
                </div>
            </div>
        )
    }

    if (loading || !article) {
        return (
            <div className="main-card-container">
                <div className="content article-loading">
                    <p className="article-loading-text">Звернення до архівного сектора…</p>
                </div>
            </div>
        )
    }

    const displayEncrypted = Boolean(encryptedConfig) && (!isUnlocked || showCipherRaw)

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
                    const headingText = displayEncrypted
                        ? encryptTextBySpec(section.heading, encryptedConfig.cipherType, encryptedConfig.cipherParam)
                        : section.heading

                    const paragraphs = section.paragraphs.map((segments, j) => {
                        const segsToRender = displayEncrypted
                            ? encryptSegments(segments, encryptedConfig.cipherType, encryptedConfig.cipherParam)
                            : segments
                        return (
                            <p key={j} className={displayEncrypted ? 'encrypted-body-text' : undefined}>
                                <RichText segments={segsToRender} />
                            </p>
                        )
                    })

                    return (
                        <section key={i}>
                            <div>
                                {i === 0 ? (
                                    <h1>
                                        {displayEncrypted ? (
                                            <span className="encrypted-heading">{headingText}</span>
                                        ) : (
                                            <CipherText text={headingText} ambientFlicker />
                                        )}
                                    </h1>
                                ) : (
                                    <h2>{headingText}</h2>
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

                {encryptedConfig && !isUnlocked && (
                    <DecryptorBox
                        config={encryptedConfig}
                        onUnlocked={(rewardKey) => {
                            if (rewardKey) setRewardToast(rewardKey)
                            setUnlockVersion((v) => v + 1)
                        }}
                    />
                )}

                {encryptedConfig && isUnlocked && (
                    <div className="quiet-raw-toggle-row">
                        {rewardToast && (
                            <span className="decryptor-reward-quiet">
                                Зафіксовано фрагмент: {rewardToast.id} // {rewardToast.token}
                            </span>
                        )}
                        <button
                            type="button"
                            className="quiet-link-btn"
                            onClick={() => setShowCipherRaw((v) => !v)}
                        >
                            {showCipherRaw ? '[ читати ]' : '[ оригінал ]'}
                        </button>
                    </div>
                )}

                {!displayEncrypted && cluesHosted.length > 0 && (
                    <ClueMarginalia clues={cluesHosted} />
                )}

                {article.slug === 'classic-space' && (
                    <div style={{ width: '100%', maxWidth: '1200px', margin: '30px auto 24px', boxSizing: 'border-box' }}>
                        <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: '#666' }}>Завантаження 3D-моделі…</div>}>
                            <SpeederViewer height="380px" />
                        </Suspense>
                    </div>
                )}

                {related.length > 0 && (
                    <section className="related-mysteries" aria-label="Пов'язані таємниці">
                        <hr className="retro-hr" />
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
                                            {item.isAnomalyLink ? 'SEC-██ // ANOMALY' : (relCat?.code || 'SEC')}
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
