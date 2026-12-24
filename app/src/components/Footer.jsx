import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { pick, randomInt } from '../utils/random.js'
import { checkPrefersReducedMotion } from '../utils/anomaly.js'
import {
    months,
    parsoids,
    footerLinks,
    retroBadgePool,
    randomHitCounter,
} from '../data/fun.js'

export default function Footer() {
    const location = useLocation()
    const navigate = useNavigate()
    const [dateClicks, setDateClicks] = useState(0)

    const edited = useMemo(() => ({
        hour: randomInt(49),
        minute: String(randomInt(99)).padStart(2, '0'),
        day: randomInt(365),
        month: pick(months),
        year: randomInt(3000),
        parsoid: pick(parsoids),
        badges: [...retroBadgePool].sort(() => Math.random() - 0.5).slice(0, 3),
    }), [location.pathname])

    const [hitCount, setHitCount] = useState(() => randomHitCounter())

    useEffect(() => {
        setHitCount(randomHitCounter())
    }, [location.pathname])

    useEffect(() => {
        if (checkPrefersReducedMotion()) return
        const interval = setInterval(() => {
            setHitCount(randomHitCounter())
        }, 5000)
        return () => clearInterval(interval)
    }, [])

    const handleDateClick = () => {
        const next = dateClicks + 1
        if (next >= 3) {
            setDateClicks(0)
            navigate('/article/archive-005')
            return
        }
        setDateClicks(next)
    }

    return (
        <footer>
            <hr className="retro-hr" />
            <p>
                Цю сторінку востаннє відредаговано о{' '}
                <span
                    className="footer-date-trigger"
                    onClick={handleDateClick}
                    title="Редакційна мітка часу"
                >
                    <span className="hour">{edited.hour}</span>:<span className="minute">{edited.minute}</span>,{' '}
                    <span className="day">{edited.day}</span> <span className="month">{edited.month}</span>{' '}
                    <span className="year">{edited.year}</span>
                </span>
                . Сторінку було відрендерено за допомогою <span className="parsoid">{edited.parsoid}</span>.
            </p>
            <div className="retro-hit-row">
                <span className="retro-hit-label">Відвідувач №</span>
                <span className="retro-hit-counter">{hitCount}</span>
            </div>
            <div className="retro-badge-row">
                {edited.badges.map((text, idx) => (
                    <span key={idx} className="retro-badge-88">
                        {text.split('\n').map((line, i) => (
                            <span key={i}>{line}{i === 0 ? <br /> : null}</span>
                        ))}
                    </span>
                ))}
                <Link to="/terminal" className="retro-badge-88 retro-badge-link">SEC-00<br />MIRROR 1998</Link>
            </div>
            <div className="footer-a">
                {footerLinks.map((label) => {
                    if (label === 'Статистика') {
                        return <Link key={label} to="/archive">{label}</Link>
                    }
                    if (label === 'Індекс SEC-██') {
                        return <Link key={label} to="/sec-00" className="footer-anomaly-link">{label}</Link>
                    }
                    return <a key={label} href="#/" onClick={(e) => e.preventDefault()}>{label}</a>
                })}
            </div>
        </footer>
    )
}
