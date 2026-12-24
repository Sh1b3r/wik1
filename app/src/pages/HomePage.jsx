import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ARTICLE_INDEX, HIDDEN_INDEX, CATEGORIES } from '../data/catalog.js'
import {
    ENCRYPTED_ARTICLES,
    SECTOR_KEYS,
    getUnlockedArticles,
    getCollectedSectorKeys,
} from '../data/argNetwork.js'
import { months, weekdayArr } from '../data/fun.js'
import { getRandomElementsWithMaxRepeat, pick, randomInt } from '../utils/random.js'
import { shouldTriggerAnomaly } from '../utils/anomaly.js'
import WikiCard from '../components/WikiCard.jsx'

const LEFT_CARDS_LIMIT = 5
const RIGHT_CARDS_LIMIT = 6
const BOTTOM_CARDS_LIMIT = 1

export default function HomePage() {
    useEffect(() => {
        document.title = 'Вікіпедія — вільна енциклопедія (дзеркало 1998–2002)'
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
        day: randomInt(365),
        year: randomInt(3000),
        month: pick(months),
        weekday: pick(weekdayArr),
        counters: [
            randomInt(1000000000),
            randomInt(1000000000),
            randomInt(1000000000),
        ],
    }), [])

    const unlockedCount = getUnlockedArticles().length
    const keysCount = getCollectedSectorKeys().length

    return (
        <main className="mw-content-container">
            <div className="main-card-container">
                <div className="main-card">
                    <div className="left-card">
                        <h1>Ласкаво просимо до Вікіпедії</h1>
                        <p>вільної енциклопедії, яку може редагувати кожен.</p>
                        <p>Українська Вікіпедія заснована {hero.day} {hero.month} {hero.year} року.</p>
                        <p>{hero.weekday}, {hero.day} {hero.month} {hero.year} року</p>
                    </div>
                    <div className="right">
                        <p><span className="article">{hero.counters[0]}</span> статті українською <span className="indexed-hint">(індексовано: {ARTICLE_INDEX.length})</span></p>
                        <p><span className="article">{hero.counters[1]}</span> зареєстрованих дописувачів</p>
                        <p><span className="article">{hero.counters[2]}</span> з них активні останнього місяця</p>
                    </div>
                </div>
            </div>

            <div className="retro-arg-strip">
                <span>
                    🔒 Зашифровані матеріали: <b>{unlockedCount} / {ENCRYPTED_ARTICLES.length}</b> розшифровано
                </span>
                <span className="retro-pipe">|</span>
                <span>
                    ★ Ключі Секторів: <b>{keysCount} / {SECTOR_KEYS.length}</b>
                </span>
                <span className="retro-pipe">|</span>
                <Link to="/terminal">[ Відкрити Дешифратор 1998 ]</Link>
                <span className="retro-pipe">|</span>
                <Link to="/sec-00">[ Шлюз /sec-00/ ]</Link>
            </div>

            <nav className="home-categories-bar" aria-label="Розділи архіву">
                <div className="home-categories-list">
                    {CATEGORIES.map((cat) => (
                        <Link key={cat.id} to={`/archive?cat=${cat.id}`} className="home-category-chip">
                            <span className="home-cat-code">{cat.code}</span>
                            <span>{cat.name}</span>
                            <span className="home-cat-count">({cat.count})</span>
                        </Link>
                    ))}
                </div>
                <Link to="/archive" className="home-archive-all-link">
                    Повний каталог усіх {ARTICLE_INDEX.length} статей →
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
