import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { mistakes } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { incrementRedLinkClicks } from '../utils/anomaly.js'
import { useHoverScramble } from './ScrambleLink.jsx'

// Лінк між статтями: із відомим slug веде на статтю (спалах шифру на hover),
// без нього — «червоний лінк» неіснуючої статті (безперервний gibberish на hover,
// 7-й клік відкриває entry-00-61).
export default function WikiLink({ to, children }) {
    const [mistake, setMistake] = useState(() => pick(mistakes))
    const internalTitle = useMemo(
        () => (Math.random() < 0.35 ? pick(mistakes) : undefined),
        []
    )
    const [flashing, setFlashing] = useState(false)
    const navigate = useNavigate()

    const { displayText, isScrambling, handlers } = useHoverScramble(children, {
        mode: to ? 'burst' : 'sustain',
        duration: 340,
    })

    if (!to) {
        const handleClick = (e) => {
            e.preventDefault()
            if (incrementRedLinkClicks(7)) {
                navigate('/article/entry-00-61')
                return
            }
            setFlashing(true)
            setTimeout(() => setFlashing(false), 650)
        }

        const handleMouseEnter = (e) => {
            setMistake(pick(mistakes))
            handlers.onMouseEnter(e)
        }

        const cls = [
            'new',
            flashing ? 'red-link-flash' : '',
            isScrambling ? 'scramble-link-active' : '',
        ].filter(Boolean).join(' ')

        return (
            <a
                className={cls}
                title={mistake}
                href="#/"
                onClick={handleClick}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handlers.onMouseLeave}
                onFocus={handleMouseEnter}
                onBlur={handlers.onBlur}
            >
                {displayText}
            </a>
        )
    }

    return (
        <Link to={`/article/${to}`} title={internalTitle} {...handlers}>
            {displayText}
        </Link>
    )
}
