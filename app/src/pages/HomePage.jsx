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
import WikiCard from '../components/WikiCard.jsx'

const LEFT_CARDS_LIMIT = 5
const RIGHT_CARDS_LIMIT = 6
const BOTTOM_CARDS_LIMIT = 1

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

    const hero = useMemo(() => ({
        heading: pick(welcomeHeadingVariants),
        subtitle: pick(welcomeSubVariants),
        day: randomInt(365),
        year: randomInt(3000),
        month: pick(months),
        weekday: pick(weekdayArr),
        totalArchiveLabel: randomFakeCount(),
        catCounts: CATEGORIES.map(() => randomSmallFakeCount()),
    }), [])

    const [liveCounters, setLiveCounters] = useState(() => [
        randomHeroNumber(),
        randomHeroNumber(),
        randomHeroNumber(),
    ])

    useEffect(() => {
        if (checkPrefersReducedMotion()) return
        const interval = setInterval(() => {
            setLiveCounters([
                randomHeroNumber(),
                randomHeroNumber(),
                randomHeroNumber(),
            ])
        }, 3500)
        return () => clearInterval(interval)
    }, [])

    return (
        <main className="mw-content-container">
            <div className="main-card-container">
                <div className="main-card">
                    <div className="left-card">
                        <h1 title="Ласкаво просимо до Вікіпедії">{hero.heading}</h1>
                        <p title="вільної енциклопедії, яку може редагувати кожен.">{hero.subtitle}</p>
                        <p>Українська Вікіпедія заснована <span className="day">{hero.day}</span> <span className="month">{hero.month}</span> <span className="year">{hero.year}</span> року.</p>
                        <p><span className="weekday">{hero.weekday}</span>, <span className="day">{hero.day}</span> <span className="month">{hero.month}</span> <span className="year">{hero.year}</span> року</p>
                    </div>
                    <div className="right">
                        <p><span className="article">{liveCounters[0]}</span> статті українською</p>
                        <p><span className="article">{liveCounters[1]}</span> зареєстрованих дописувачів</p>
                        <p><span className="article">{liveCounters[2]}</span> з них активні останнього місяця</p>
                    </div>
                </div>
            </div>

            <nav className="home-categories-bar" aria-label="Розділи архіву">
                <div className="home-categories-list">
                    {CATEGORIES.map((cat, idx) => (
                        <Link key={cat.id} to={`/archive?cat=${cat.id}`} className="home-category-chip">
                            <span className="home-cat-code">{cat.code}</span>
                            <span>{cat.name}</span>
                            <span className="home-cat-count">({hero.catCounts[idx]})</span>
                        </Link>
                    ))}
                </div>
                <Link to="/archive" className="home-archive-all-link">
                    Повний каталог архіву ({hero.totalArchiveLabel}) →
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
