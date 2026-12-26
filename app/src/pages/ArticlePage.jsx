import { useEffect, useMemo, useState, lazy, Suspense } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
    getIndexEntry,
    getCategoryMeta,
    loadArticleBySlug,
    getRelatedArticles,
} from '../data/catalog.js'
import {
    getArchiveProgression,
    getEncryptedConfig,
    getCluesHostedInArticle,
    getEmbeddedSeamsForArticle,
    getEscalationNotice,
    getObserverProfile,
    isArticleUnlocked,
    getClearArchiveMode,
    pickBlockCipher,
    getHiddenDiscoveryPayload,
} from '../data/argNetwork.js'
import { encryptSegments, encryptTextBySpec } from '../utils/ciphers.js'
import { mistakes } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { recordDiscoveredArchive, resolveArchiveSlug } from '../utils/anomaly.js'
import { playHiddenEntryPulse, playUnlockRelaySound } from '../utils/radioSynth.js'
import {
    localizeKeyWord,
    pickDriftedUiText,
    pickArticleDriftFragment,
} from '../utils/localeDrift.js'
import RichText from '../components/RichText.jsx'
import CipherText from '../components/CipherText.jsx'
import DecryptorBox from '../components/DecryptorBox.jsx'
import ClueMarginalia from '../components/ClueMarginalia.jsx'
import ScrambleLink from '../components/ScrambleLink.jsx'
import InterceptedRecordingsPanel from '../components/InterceptedRecordingsPanel.jsx'

const SpeederViewer = lazy(() => import('../components/SpeederViewer.jsx'))

export default function ArticlePage() {
    const { slug: rawSlug } = useParams()
    const slug = useMemo(() => resolveArchiveSlug(rawSlug), [rawSlug])
    const indexEntry = useMemo(() => (slug ? getIndexEntry(slug) : null), [slug])
    const [article, setArticle] = useState(null)
    const [loading, setLoading] = useState(Boolean(indexEntry))
    const [unlockVersion, setUnlockVersion] = useState(0)
    const [showCipherRaw, setShowCipherRaw] = useState(false)
    const [rewardToast, setRewardToast] = useState(null)
    const [unlockedPeers, setUnlockedPeers] = useState([])
    const notFoundText = useMemo(() => pick(mistakes), [slug])

    useEffect(() => {
        window.scrollTo(0, 0)
        document.documentElement.scrollTop = 0
        document.body.scrollTop = 0
        setShowCipherRaw(false)
        setRewardToast(null)
        setUnlockedPeers([])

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
                if (loaded) {
                    const enc = getEncryptedConfig(loaded.slug)
                    const locked = Boolean(enc) && !isArticleUnlocked(loaded.slug) && !getClearArchiveMode()
                    document.title = locked
                        ? encryptTextBySpec(loaded.title, enc.cipherType, enc.cipherParam)
                        : `${loaded.title} — Вікіпедія`
                } else {
                    document.title = 'Вікіпедія'
                }
                if (loaded?.hidden) {
                    recordDiscoveredArchive(loaded.slug)
                    playHiddenEntryPulse()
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

    const displayEncrypted = Boolean(encryptedConfig) && (!isUnlocked || showCipherRaw)
    const encodedDiscoveryPayload = useMemo(
        () => (displayEncrypted && encryptedConfig ? getHiddenDiscoveryPayload(encryptedConfig) : ''),
        [displayEncrypted, encryptedConfig]
    )

    useEffect(() => {
        if (!article) return
        if (displayEncrypted && encryptedConfig) {
            document.title = encryptTextBySpec(article.title, encryptedConfig.cipherType, encryptedConfig.cipherParam)
        } else {
            document.title = `${article.title} — Вікіпедія`
        }
    }, [article, displayEncrypted, encryptedConfig])

    const cluesHosted = useMemo(
        () => (slug ? getCluesHostedInArticle(slug) : []),
        [slug]
    )

    const embeddedSeams = useMemo(
        () => (slug ? getEmbeddedSeamsForArticle(slug) : []),
        [slug]
    )

    const siteSubText = useMemo(
        () => pickDriftedUiText('siteSub', { driftChance: 0.22 }),
        [slug]
    )

    const seeAlsoText = useMemo(
        () => pickDriftedUiText('seeAlso', { driftChance: 0.2 }),
        [slug]
    )

    const driftFragment = useMemo(
        () => (slug ? pickArticleDriftFragment(slug) : null),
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

    const progression = useMemo(() => getArchiveProgression(), [unlockVersion, slug])
    const escalationNote = useMemo(() => {
        if (progression.act < 2 || !article || article.hidden) return null
        return getEscalationNotice(
            progression.act,
            getObserverProfile().id,
            progression.keysCount,
            progression.unlockedCount
        )
    }, [progression, article])

    if (!indexEntry && !loading) {
        return (
            <div className="main-card-container">
                <div className="content">
                    <h1>{notFoundText}</h1>
                    <p>Такої статті не існує. <Link to="/">Повернутися на головну</Link> або переглянути <Link to="/archive">покажчик статей</Link>.</p>
                </div>
            </div>
        )
    }

    if (loading || !article) {
        return (
            <div className="main-card-container">
                <div className="content article-loading">
                    <p className="article-loading-text">Завантаження сторінки…</p>
                </div>
            </div>
        )
    }

    let blockIdx = 0

    return (
        <div className="main-card-container">
            <div className="content">
                <div className="wiki-site-sub">
                    {displayEncrypted ? (
                        <span className="encrypted-brand-subline">
                            <span className="encrypted-brand-chip">{encodedDiscoveryPayload}</span>{' '}
                            <Link
                                to={`/terminal?input=${encodeURIComponent(encodedDiscoveryPayload)}`}
                                className="chip-send-link"
                                aria-label="→"
                            >
                                [⧉]
                            </Link>
                        </span>
                    ) : (
                        <>
                            <span>{siteSubText}</span>
                            {!article.hidden && categoryMeta && (
                                <>
                                    {' '}
                                    <span className="wiki-sub-cat">
                                        Категорія: <Link to={`/archive?cat=${categoryMeta.id}`}>{categoryMeta.name}</Link>
                                    </span>
                                </>
                            )}
                            {article.hidden && (
                                <span className="wiki-sub-cat"> [{article.id}]</span>
                            )}
                        </>
                    )}
                </div>

                {article.sections.map((section, i) => {
                    const headingCipher = displayEncrypted
                        ? pickBlockCipher(encryptedConfig, blockIdx++, slug)
                        : null
                    const headingText = displayEncrypted
                        ? encryptTextBySpec(section.heading, headingCipher.cipherType, headingCipher.cipherParam)
                        : section.heading

                    const paragraphs = section.paragraphs.map((segments, j) => {
                        const pCipher = displayEncrypted
                            ? pickBlockCipher(encryptedConfig, blockIdx++, slug)
                            : null
                        const segsToRender = displayEncrypted
                            ? encryptSegments(segments, pCipher.cipherType, pCipher.cipherParam)
                            : segments
                        return (
                            <p key={j} className={displayEncrypted ? 'encrypted-body-text' : undefined}>
                                <RichText
                                    segments={segsToRender}
                                    unlockVersion={unlockVersion}
                                    onRedactionUnlock={() => setUnlockVersion((v) => v + 1)}
                                />
                            </p>
                        )
                    })

                    const isMidSection = i === Math.floor(article.sections.length / 2)
                    const isLastSection = i === article.sections.length - 1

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
                                {paragraphs}
                                {!displayEncrypted && !article.hidden && isMidSection && driftFragment && (
                                    <p className="locale-drift-fragment">{driftFragment}</p>
                                )}
                                {!displayEncrypted && !article.hidden && isLastSection && embeddedSeams.map((seam) => (
                                    <p key={seam.id} className="seam-embedded-paragraph">
                                        {seam.before}
                                        <span className="subtle-key-word">
                                            {localizeKeyWord(seam.translations, seam.id)}
                                        </span>
                                        {seam.after}
                                    </p>
                                ))}
                            </div>
                        </section>
                    )
                })}

                {encryptedConfig && !isUnlocked && (
                    <DecryptorBox
                        key={encryptedConfig.slug}
                        config={encryptedConfig}
                        onUnlocked={(rewardKey, clusterPeers) => {
                            playUnlockRelaySound()
                            if (rewardKey) setRewardToast(rewardKey)
                            if (Array.isArray(clusterPeers) && clusterPeers.length > 0) {
                                setUnlockedPeers(clusterPeers)
                            }
                            setUnlockVersion((v) => v + 1)
                        }}
                    />
                )}

                {encryptedConfig && isUnlocked && rewardToast && (
                    <div className="keystone-stamp-banner" role="status">
                        <span>
                            ★ ЗАФІКСОВАНО КЛЮЧ СЕКТОРА: <strong>{rewardToast.id} // {rewardToast.token}</strong>{' '}
                            ({progression.keysCount}/{progression.totalKeys})
                        </span>
                        <Link to={progression.keysCount >= progression.totalKeys ? '/sec-00' : '/terminal'} className="keystone-stamp-link">
                            {progression.keysCount >= progression.totalKeys
                                ? '[ → ВІДКРИТИ /sec-00/ ]'
                                : '[ → Карта секторів ]'}
                        </Link>
                    </div>
                )}

                {encryptedConfig && isUnlocked && unlockedPeers.length > 0 && (
                    <div className="cluster-cascade-row">
                        <span>↳ +{unlockedPeers.length}</span>
                        {unlockedPeers.map((peerSlug) => {
                            const peerMeta = getIndexEntry(peerSlug)
                            return (
                                <ScrambleLink key={peerSlug} to={`/article/${peerSlug}`}>
                                    {peerMeta ? peerMeta.id : peerSlug}
                                </ScrambleLink>
                            )
                        })}
                    </div>
                )}

                {encryptedConfig && isUnlocked && (
                    <div className="quiet-raw-toggle-row">
                        <button
                            type="button"
                            className="quiet-link-btn"
                            onClick={() => setShowCipherRaw((v) => !v)}
                        >
                            {showCipherRaw ? '[ читати ]' : '[ оригінал ]'}
                        </button>
                    </div>
                )}

                {!displayEncrypted && escalationNote && (
                    <div className="archive-escalation-note">{escalationNote}</div>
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

                {article.slug === 'entry-intercepts' && (
                    <InterceptedRecordingsPanel />
                )}

                {related.length > 0 && (
                    <section className="wiki-see-also-section" aria-label={seeAlsoText}>
                        <h2>{seeAlsoText}</h2>
                        <ul className="wiki-see-also">
                            {related.map((item) => (
                                <li key={item.slug}>
                                    <ScrambleLink to={`/article/${item.slug}`}>
                                        {item.id}
                                    </ScrambleLink>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    )
}
