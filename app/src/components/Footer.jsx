import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { pick, randomInt } from '../utils/random.js'
import { months, parsoids, footerLinks } from '../data/fun.js'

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
    }), [location.pathname])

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
            <div className="footer-a">
                {footerLinks.map((label) => {
                    if (label === 'Статистика') {
                        return <Link key={label} to="/archive">{label}</Link>
                    }
                    if (label === 'Індекс SEC-██') {
                        return <Link key={label} to="/archive?cat=all" className="footer-anomaly-link">{label}</Link>
                    }
                    return <a key={label} href="#/" onClick={(e) => e.preventDefault()}>{label}</a>
                })}
            </div>
        </footer>
    )
}
