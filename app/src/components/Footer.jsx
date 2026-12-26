import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { pick, randomInt } from '../utils/random.js'
import { checkPrefersReducedMotion } from '../utils/anomaly.js'
import { FOOTER_MUTATION_MS, pickMinoritySet } from '../utils/mutation.js'
import { pickDriftedUiText } from '../utils/localeDrift.js'
import {
    months,
    parsoids,
    footerLinks,
    retroBadgePool,
    randomHitCounter,
} from '../data/fun.js'
import {
    getArchiveProgression,
    getEscalationNotice,
    getObserverProfile,
} from '../data/argNetwork.js'
import { MutatingText, RouletteNumber } from './MutatingSlot.jsx'
import ScrambleLink from './ScrambleLink.jsx'

const FOOTER_TEXT_KEYS = ['month', 'parsoid', 'visitorLabel']
const FOOTER_NUM_KEYS = ['hitCount', 'hour', 'minute', 'day', 'year']

function createEditedState() {
    return {
        hour: String(randomInt(49)),
        minute: String(randomInt(99)).padStart(2, '0'),
        day: String(randomInt(365)),
        month: pick(months),
        year: String(randomInt(3000)),
        parsoid: pick(parsoids),
        badges: [...retroBadgePool].sort(() => Math.random() - 0.5).slice(0, 3),
    }
}

export default function Footer() {
    const location = useLocation()
    const navigate = useNavigate()
    const [dateClicks, setDateClicks] = useState(0)

    const [edited, setEdited] = useState(createEditedState)
    const [hitCount, setHitCount] = useState(() => randomHitCounter())
    const [visitorLabel, setVisitorLabel] = useState(() => pickDriftedUiText('footerVisitor', { driftChance: 0.22 }))
    const [escalationLine, setEscalationLine] = useState(() => {
        const p = getArchiveProgression()
        return getEscalationNotice(p.act, getObserverProfile().id, p.keysCount, p.unlockedCount)
    })
    const [animFlags, setAnimFlags] = useState(() => ({
        text: pickMinoritySet(FOOTER_TEXT_KEYS, { rate: 0.3 }),
        nums: pickMinoritySet(FOOTER_NUM_KEYS, { rate: 0.28 }),
    }))

    useEffect(() => {
        setEdited(createEditedState())
        setHitCount(randomHitCounter())
        const p = getArchiveProgression()
        setEscalationLine(getEscalationNotice(p.act, getObserverProfile().id, p.keysCount, p.unlockedCount))
    }, [location.pathname])

    useEffect(() => {
        if (checkPrefersReducedMotion()) return
        const interval = setInterval(() => {
            setAnimFlags({
                text: pickMinoritySet(FOOTER_TEXT_KEYS, { rate: 0.3 }),
                nums: pickMinoritySet(FOOTER_NUM_KEYS, { rate: 0.28 }),
            })
            setHitCount(randomHitCounter())
            if (Math.random() < 0.35) {
                setVisitorLabel(pickDriftedUiText('footerVisitor', { driftChance: 0.4 }))
            }
            setEdited((prev) => {
                const p = getArchiveProgression()
                setEscalationLine(getEscalationNotice(p.act, getObserverProfile().id, p.keysCount, p.unlockedCount))
                const keys = ['hour', 'minute', 'day', 'month', 'year', 'parsoid']
                const toMutate = Math.random() < 0.5 ? 1 : 2
                const next = { ...prev }
                for (let k = 0; k < toMutate; k++) {
                    const field = pick(keys)
                    if (field === 'hour') next.hour = p.act >= 3 && Math.random() < 0.35 ? '00' : String(randomInt(49))
                    else if (field === 'minute') next.minute = p.act >= 3 && Math.random() < 0.35 ? '61' : String(randomInt(99)).padStart(2, '0')
                    else if (field === 'day') next.day = String(randomInt(365))
                    else if (field === 'month') next.month = pick(months)
                    else if (field === 'year') next.year = String(randomInt(3000))
                    else if (field === 'parsoid') next.parsoid = pick(parsoids)
                }
                return next
            })
        }, FOOTER_MUTATION_MS)
        return () => clearInterval(interval)
    }, [])

    const handleDateClick = () => {
        const next = dateClicks + 1
        if (next >= 3) {
            setDateClicks(0)
            navigate('/article/entry-32-13')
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
                    <RouletteNumber value={edited.hour} animated={animFlags.nums.has('hour')} className="hour" />:
                    <RouletteNumber value={edited.minute} animated={animFlags.nums.has('minute')} className="minute" />,{' '}
                    <RouletteNumber value={edited.day} animated={animFlags.nums.has('day')} className="day" />{' '}
                    <MutatingText value={edited.month} animated={animFlags.text.has('month')} className="month" />{' '}
                    <RouletteNumber value={edited.year} animated={animFlags.nums.has('year')} className="year" />
                </span>
                . Сторінку було відрендерено за допомогою{' '}
                <MutatingText value={edited.parsoid} animated={animFlags.text.has('parsoid')} className="parsoid" />.
            </p>
            {escalationLine && (
                <div className="footer-escalation-line">{escalationLine}</div>
            )}
            <div className="retro-hit-row">
                <MutatingText
                    value={visitorLabel}
                    animated={animFlags.text.has('visitorLabel')}
                    className="retro-hit-label"
                />
                <RouletteNumber
                    value={hitCount}
                    animated={animFlags.nums.has('hitCount')}
                    className="retro-hit-counter"
                />
            </div>
            <div className="retro-badge-row">
                {edited.badges.map((text, idx) => (
                    <span key={idx} className="retro-badge-88">
                        {text.split('\n').map((line, i) => (
                            <span key={i}>{line}{i === 0 ? <br /> : null}</span>
                        ))}
                    </span>
                ))}
                <Link to="/terminal" className="retro-badge-88 retro-badge-link">MIRROR<br />1998</Link>
            </div>
            <div className="footer-a">
                {footerLinks.map((label) => {
                    if (label === 'Статистика') {
                        return <ScrambleLink key={label} to="/archive" mode="burst">{label}</ScrambleLink>
                    }
                    if (label === '№ -0.00') {
                        return (
                            <ScrambleLink key={label} to="/sec-00" mode="burst" className="footer-anomaly-link">
                                {label}
                            </ScrambleLink>
                        )
                    }
                    return (
                        <ScrambleLink key={label} href="#/" mode="sustain" onClick={(e) => e.preventDefault()}>
                            {label}
                        </ScrambleLink>
                    )
                })}
            </div>
        </footer>
    )
}
