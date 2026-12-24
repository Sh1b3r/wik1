import { Link } from 'react-router-dom'

export default function ClueMarginalia({ clues }) {
    if (!Array.isArray(clues) || clues.length === 0) return null

    return (
        <section className="marginalia-container" aria-label="Перехоплені маргіналії">
            {clues.map((clue) => {
                const decodeUrl = `/terminal?cipher=${encodeURIComponent(clue.clueCipher)}&input=${encodeURIComponent(clue.encodedClue)}`
                return (
                    <fieldset key={clue.targetSlug} className="marginalia-box">
                        <legend className="marginalia-legend">
                            // ПЕРЕХОПЛЕНА МАРГІНАЛІЯ [{clue.sector} · {clue.clueCipherLabel}]
                        </legend>
                        <pre className="marginalia-code">{clue.encodedClue}</pre>
                        <div className="marginalia-actions">
                            <Link to={decodeUrl} className="retro-btn marginalia-btn">
                                [ ВІДКРИТИ У ДЕШИФРАТОРІ → ]
                            </Link>
                            <span className="marginalia-hint">
                                Підказка веде до зашифрованої статті: <code>{clue.targetSlug}</code>
                            </span>
                        </div>
                    </fieldset>
                )
            })}
        </section>
    )
}
