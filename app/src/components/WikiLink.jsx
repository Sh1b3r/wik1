import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { mistakes } from '../data/fun.js'
import { pick } from '../utils/random.js'
import { incrementRedLinkClicks } from '../utils/anomaly.js'

// Лінк між статтями: із відомим slug веде на статтю,
// без нього — «червоний лінк» неіснуючої статті (7-й клік відкриває archive-001).
export default function WikiLink({ to, children }) {
    const mistake = useMemo(() => pick(mistakes), [])
    const [flashing, setFlashing] = useState(false)
    const navigate = useNavigate()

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

        return (
            <a
                className={flashing ? 'new red-link-flash' : 'new'}
                title={mistake}
                href="#/"
                onClick={handleClick}
            >
                {children}
            </a>
        )
    }

    return <Link to={`/article/${to}`}>{children}</Link>
}
