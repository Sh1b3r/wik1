import { Link } from 'react-router-dom'

export default function ClueMarginalia({ clues }) {
    if (!Array.isArray(clues) || clues.length === 0) return null

    return (
        <section className="marginalia-container" aria-label="Примітки індексатора">
            {clues.map((clue) => {
                const decodeUrl = `/terminal?cipher=${encodeURIComponent(clue.clueCipher)}&input=${encodeURIComponent(clue.encodedClue)}`
                return (
                    <div key={clue.clueId} className="marginalia-quiet-note">
                        <div className="marginalia-quiet-head">
                            <span>[Примітка індексатора · {clue.clueCipherLabel}]</span>
                            <Link to={decodeUrl} className="marginalia-quiet-link">→ дешифратор</Link>
                        </div>
                        <pre className="marginalia-quiet-code">{clue.encodedClue}</pre>
                    </div>
                )
            })}
        </section>
    )
}
