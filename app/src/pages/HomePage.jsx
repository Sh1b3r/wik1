import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ARTICLE_INDEX, HIDDEN_INDEX, CATEGORIES } from '../data/catalog.js'
import {
    months,
    weekdayArr,
    welcomeHeadingVariants,
    welcomeSubVariants,
    randomHeroNumber,
    randomFakeCount,
    randomSmallFakeCount,
} from '../data/fun.js'
import { getRandomElementsWithMaxRepeat, pick, randomInt } from '../utils/random.js'
import { shouldTriggerAnomaly, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { HOME_MUTATION_MS, pickMinoritySet } from '../utils/mutation.js'
import { pickDriftedUiText } from '../utils/localeDrift.js'
import { MutatingText, RouletteNumber } from '../components/MutatingSlot.jsx'
import WikiCard from '../components/WikiCard.jsx'

// Симетрична сітка: рівна кількість карток у лівій та правій колонках
const LEFT_CARDS_LIMIT = 5
const RIGHT_CARDS_LIMIT = 5
const BOTTOM_CARDS_LIMIT = 1

const HOME_TEXT_KEYS = ['heading', 'subtitle', 'month', 'weekday']
const HOME_NUM_KEYS = [
    'counter0',
    'counter1',
    'counter2',
    'day',
    'year',
    'totalArchive',
    ...CATEGORIES.map((_, i) => `cat-${i}`),
]

function createInitialHeroState() {
    return {
        heading: pick(welcomeHeadingVariants),
        subtitle: Math.random() < 0.3
            ? pickDriftedUiText('welcomeSub', { driftChance: 0.7 })
            : pick(welcomeSubVariants),
        day: String(randomInt(365)),
        year: String(randomInt(3000)),
        month: pick(months),
        weekday: pick(weekdayArr),
        totalArchiveLabel: randomFakeCount(),
        catCounts: CATEGORIES.map(() => randomSmallFakeCount()),
        counters: [randomHeroNumber(), randomHeroNumber(), randomHeroNumber()],
    }
}

export default function HomePage() {
    useEffect(() => {
        document.title = 'Вікіпедія'
    }, [])

    const columns = useMemo(() => {
        const selected = getRandomElementsWithMaxRepeat(
            ARTICLE_INDEX,
            LEFT_CARDS_LIMIT + RIGHT_CARDS_LIMIT + BOTTOM_CARDS_LIMIT,
            1
        )

        const bottom = selected.slice(LEFT_CARDS_LIMIT + RIGHT_CARDS_LIMIT)
        if (shouldTriggerAnomaly(0.1) && HIDDEN_INDEX.length > 0) {
            bottom[0] = pick(HIDDEN_INDEX)
        }

        return {
            left: selected.slice(0, LEFT_CARDS_LIMIT),
            right: selected.slice(LEFT_CARDS_LIMIT, LEFT_CARDS_LIMIT + RIGHT_CARDS_LIMIT),
            bottom,
        }
    }, [])

    const [heroState, setHeroState] = useState(createInitialHeroState)
    const [animFlags, setAnimFlags] = useState(() => ({
        text: pickMinoritySet(HOME_TEXT_KEYS, { rate: 0.3 }),
        nums: pickMinoritySet(HOME_NUM_KEYS, { rate: 0.28 }),
    }))

    useEffect(() => {
        if (checkPrefersReducedMotion()) return
        const interval = setInterval(() => {
            setAnimFlags({
                text: pickMinoritySet(HOME_TEXT_KEYS, { rate: 0.3 }),
                nums: pickMinoritySet(HOME_NUM_KEYS, { rate: 0.28 }),
            })

            setHeroState((prev) => {
                const nextCatCounts = [...prev.catCounts]
                const mutateCats = Math.min(nextCatCounts.length, Math.random() < 0.5 ? 2 : 3)
                for (let k = 0; k < mutateCats; k++) {
                    const idx = Math.floor(Math.random() * nextCatCounts.length)
                    nextCatCounts[idx] = randomSmallFakeCount()
                }

                const rotateText = Math.random() < 0.45
                const nextHeading = rotateText && Math.random() < 0.55
                    ? pick(welcomeHeadingVariants)
                    : prev.heading
                const nextSubtitle = rotateText && Math.random() < 0.55
                    ? (Math.random() < 0.35
                        ? pickDriftedUiText('welcomeSub', { driftChance: 0.75 })
                        : pick(welcomeSubVariants))
                    : prev.subtitle

                return {
                    ...prev,
                    heading: nextHeading,
                    subtitle: nextSubtitle,
                    day: Math.random() < 0.6 ? String(randomInt(365)) : prev.day,
                    year: Math.random() < 0.6 ? String(randomInt(3000)) : prev.year,
                    month: Math.random() < 0.5 ? pick(months) : prev.month,
                    weekday: Math.random() < 0.5 ? pick(weekdayArr) : prev.weekday,
                    totalArchiveLabel: Math.random() < 0.7 ? randomFakeCount() : prev.totalArchiveLabel,
                    catCounts: nextCatCounts,
                    counters: [
                        randomHeroNumber(),
                        randomHeroNumber(),
                        randomHeroNumber(),
                    ],
                }
            })
        }, HOME_MUTATION_MS)
        return () => clearInterval(interval)
    }, [])

    return (
        <main className="mw-content-container">
            <div className="main-card-container">
                <div className="main-card">
                    <div className="left-card">
                        <h1 title="Ласкаво просимо до Вікіпедії">
                            <MutatingText value={heroState.heading} animated={animFlags.text.has('heading')} />
                        </h1>
                        <p title="вільної енциклопедії, яку може редагувати кожен.">
                            <MutatingText value={heroState.subtitle} animated={animFlags.text.has('subtitle')} />
                        </p>
                        <p>
                            Українська Вікіпедія заснована{' '}
                            <RouletteNumber value={heroState.day} animated={animFlags.nums.has('day')} className="day" />{' '}
                            <MutatingText value={heroState.month} animated={animFlags.text.has('month')} className="month" />{' '}
                            <RouletteNumber value={heroState.year} animated={animFlags.nums.has('year')} className="year" /> року.
                        </p>
                        <p>
                            <MutatingText value={heroState.weekday} animated={animFlags.text.has('weekday')} className="weekday" />,{' '}
                            <RouletteNumber value={heroState.day} animated={animFlags.nums.has('day')} className="day" />{' '}
                            <MutatingText value={heroState.month} animated={animFlags.text.has('month')} className="month" />{' '}
                            <RouletteNumber value={heroState.year} animated={animFlags.nums.has('year')} className="year" /> року
                        </p>
                    </div>
                    <div className="right">
                        <p>
                            <RouletteNumber value={heroState.counters[0]} animated={animFlags.nums.has('counter0')} className="article" />{' '}
                            статті українською
                        </p>
                        <p>
                            <RouletteNumber value={heroState.counters[1]} animated={animFlags.nums.has('counter1')} className="article" />{' '}
                            зареєстрованих дописувачів
                        </p>
                        <p>
                            <RouletteNumber value={heroState.counters[2]} animated={animFlags.nums.has('counter2')} className="article" />{' '}
                            з них активні останнього місяця
                        </p>
                    </div>
                </div>
            </div>

            <nav className="home-categories-bar" aria-label="Тематичні розділи">
                <div className="home-categories-list">
                    {CATEGORIES.map((cat, idx) => (
                        <Link key={cat.id} to={`/archive?cat=${cat.id}`} className="home-category-chip">
                            <span>{cat.name}</span>
                            <span className="home-cat-count">
                                (<RouletteNumber value={heroState.catCounts[idx]} animated={animFlags.nums.has(`cat-${idx}`)} />)
                            </span>
                        </Link>
                    ))}
                </div>
                <Link to="/archive" className="home-archive-all-link">
                    Покажчик усіх статей (<RouletteNumber value={heroState.totalArchiveLabel} animated={animFlags.nums.has('totalArchive')} />) →
                </Link>
            </nav>

            <div className="mw-page-container" id="pageWrapper">
                <div className="mw-page-container-inner">
                    <div className="wiki-main-page-grid">
                        <div className="col-left">
                            {columns.left.map((article, i) => (
                                <WikiCard key={`left-${i}-${article.slug}`} article={article} variant="left" />
                            ))}
                        </div>
                        <div className="col-right">
                            {columns.right.map((article, i) => (
                                <WikiCard key={`right-${i}-${article.slug}`} article={article} variant="right" />
                            ))}
                        </div>
                    </div>
                    <div className="col-bottom">
                        {columns.bottom.map((article, i) => (
                            <WikiCard key={`bottom-${i}-${article.slug}`} article={article} variant="bottom" />
                        ))}
                    </div>
                </div>
            </div>
        </main>
    )
}
