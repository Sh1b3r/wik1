import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import SearchForm from './SearchForm.jsx'
import { ARTICLE_INDEX, HIDDEN_INDEX } from '../data/catalog.js'
import {
    getArchiveProgression,
    getEncryptedConfig,
    isArticleReadable,
    getEncodedSiteName,
    getHiddenDiscoveryPayload,
    getObserverProfile,
} from '../data/argNetwork.js'
import {
    headerTaglines,
    wikiTitleVariants,
    navVariants,
    randomSmallFakeCount,
} from '../data/fun.js'
import {
    shouldTriggerAnomaly,
    checkPrefersReducedMotion,
    resolveArchiveSlug,
} from '../utils/anomaly.js'
import { HEADER_MUTATION_MS, pickMinoritySet } from '../utils/mutation.js'
import { pickDriftedUiText } from '../utils/localeDrift.js'
import { withFriction } from '../utils/friction.js'
import { pick } from '../utils/random.js'
import { MutatingText, RouletteNumber } from './MutatingSlot.jsx'

const HEADER_TEXT_KEYS = ['title', 'tagline', 'homeLabel', 'decryptorLabel', 'randomLabel']
const HEADER_NUM_KEYS = ['archiveCount']

function createHeaderState() {
    return {
        title: pick(wikiTitleVariants),
        tagline: pick(headerTaglines),
        archiveCount: randomSmallFakeCount(),
        homeLabel: Math.random() < 0.22 ? pickDriftedUiText('navHome', { driftChance: 0.85 }) : pick(navVariants.home),
        decryptorLabel: Math.random() < 0.22 ? pickDriftedUiText('navTools', { driftChance: 0.85 }) : pick(navVariants.decryptor),
        randomLabel: Math.random() < 0.22 ? pickDriftedUiText('navRandom', { driftChance: 0.85 }) : pick(navVariants.random),
    }
}

export default function Header() {
    const [searchOpen, setSearchOpen] = useState(false)
    const [secretClicks, setSecretClicks] = useState(0)
    const navigate = useNavigate()
    const location = useLocation()

    const [bogus, setBogus] = useState(createHeaderState)
    const [animFlags, setAnimFlags] = useState(() => ({
        text: pickMinoritySet(HEADER_TEXT_KEYS, { rate: 0.28 }),
        nums: pickMinoritySet(HEADER_NUM_KEYS, { rate: 0.28 }),
    }))

    // Визначаємо, чи ми зараз на зашифрованій статті — тоді бренд не друкується відкрито
    const lockedArticleConfig = useMemo(() => {
        const m = location.pathname.match(/^\/article\/([^/]+)/)
        if (!m) return null
        const slug = resolveArchiveSlug(decodeURIComponent(m[1]))
        const cfg = getEncryptedConfig(slug)
        if (!cfg || isArticleReadable(slug)) return null
        return cfg
    }, [location.pathname])

    const encodedBrand = useMemo(
        () => (lockedArticleConfig ? getEncodedSiteName(lockedArticleConfig) : null),
        [lockedArticleConfig]
    )
    const encodedDiscovery = useMemo(
        () => (lockedArticleConfig ? getHiddenDiscoveryPayload(lockedArticleConfig) : null),
        [lockedArticleConfig]
    )

    useEffect(() => {
        setBogus(createHeaderState())
    }, [location.pathname])

    useEffect(() => {
        if (checkPrefersReducedMotion()) return
        const interval = setInterval(() => {
            setAnimFlags({
                text: pickMinoritySet(HEADER_TEXT_KEYS, { rate: 0.28 }),
                nums: pickMinoritySet(HEADER_NUM_KEYS, { rate: 0.28 }),
            })
            setBogus((prev) => {
                const prog = getArchiveProgression()
                const prof = getObserverProfile()
                const next = { ...prev, archiveCount: randomSmallFakeCount() }
                const count = Math.random() < 0.5 ? 1 : 2
                for (let k = 0; k < count; k++) {
                    const field = pick(HEADER_TEXT_KEYS)
                    if (field === 'title') next.title = pick(wikiTitleVariants)
                    else if (field === 'tagline') {
                        if (prog.act >= 1 && Math.random() < 0.45) {
                            const whispers = prog.act >= 4
                                ? [`/sec-00/ відкрито (${prof.id})`, '0000.00 kHz чекає на виклик', 'Свідків не існувало · 7/7']
                                : prog.act >= 3
                                    ? [`0000.00 kHz реагує (${prog.keysCount}/7)`, `Зріз ${prof.id}: лишився останній сектор`, 'Активна сесія: 1 людина']
                                    : [`Зріз ${prof.id}: ${prog.keysCount}/7 ключів`, `Індекс утримує лише нерозгадане (${prog.keysCount}/7)`, 'Активна сесія: 1 людина']
                            next.tagline = pick(whispers)
                        } else {
                            next.tagline = pick(headerTaglines)
                        }
                    }
                    else if (field === 'homeLabel') next.homeLabel = Math.random() < 0.35 ? pickDriftedUiText('navHome', { driftChance: 0.85 }) : pick(navVariants.home)
                    else if (field === 'decryptorLabel') next.decryptorLabel = Math.random() < 0.35 ? pickDriftedUiText('navTools', { driftChance: 0.85 }) : pick(navVariants.decryptor)
                    else if (field === 'randomLabel') next.randomLabel = Math.random() < 0.35 ? pickDriftedUiText('navRandom', { driftChance: 0.85 }) : pick(navVariants.random)
                }
                return next
            })
        }, HEADER_MUTATION_MS)
        return () => clearInterval(interval)
    }, [])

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
            <div
                className="header-brand"
                onClick={handleLogoClick}
                style={{ cursor: 'pointer', userSelect: lockedArticleConfig ? 'text' : 'none' }}
                title={lockedArticleConfig ? undefined : 'Вікіпедія'}
            >
                {lockedArticleConfig ? (
                    <>
                        <h1 className="encrypted-brand-heading">{encodedBrand}</h1>
                        <span className="header-tagline encrypted-brand-tagline">
                            <span className="encrypted-brand-chip">{encodedDiscovery}</span>{' '}
                            <Link
                                to={`/terminal?input=${encodeURIComponent(encodedDiscovery)}`}
                                className="chip-send-link"
                                onClick={(e) => e.stopPropagation()}
                                aria-label="→"
                            >
                                [⧉]
                            </Link>
                        </span>
                    </>
                ) : (
                    <>
                        <h1>
                            <MutatingText value={bogus.title} animated={animFlags.text.has('title')} />
                        </h1>
                        <span className="header-tagline">
                            <MutatingText value={bogus.tagline} animated={animFlags.text.has('tagline')} />
                        </span>
                    </>
                )}
            </div>
            <button
                type="button"
                className="mobile-search-toggle"
                id="mobileSearchToggle"
                aria-label="Пошук"
                onClick={() => setSearchOpen((open) => !open)}
            >
                [ Пошук ]
            </button>
            <SearchForm open={searchOpen} onNavigate={() => setSearchOpen(false)} />
            <nav className="header-nav">
                <Link to="/" title="Головна сторінка">
                    <MutatingText value={bogus.homeLabel} animated={animFlags.text.has('homeLabel')} />
                </Link>
                <span className="retro-pipe">|</span>
                <Link to="/archive" title="Усі статті">
                    Усі статті (<RouletteNumber value={bogus.archiveCount} animated={animFlags.nums.has('archiveCount')} />)
                </Link>
                <span className="retro-pipe">|</span>
                <Link to="/terminal" title="Дешифратор">
                    <MutatingText value={bogus.decryptorLabel} animated={animFlags.text.has('decryptorLabel')} />
                </Link>
                <span className="retro-pipe">|</span>
                <a
                    href="#/"
                    id="random"
                    title="Випадкова стаття"
                    onClick={withFriction(
                        'nav-random',
                        (e) => {
                            e.preventDefault()
                            goRandom()
                        },
                        { alwaysPreventDefault: true, maxClicks: 2 }
                    )}
                >
                    <MutatingText value={bogus.randomLabel} animated={animFlags.text.has('randomLabel')} />
                </a>
            </nav>
        </header>
    )
}
