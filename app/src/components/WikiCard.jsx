import RichText from './RichText.jsx'
import ScrambleLink from './ScrambleLink.jsx'
import {
    getEncryptedConfig,
    isArticleUnlocked,
    getClearArchiveMode,
    encryptSnippetOrganic,
} from '../data/argNetwork.js'
import { segmentsToRawText } from '../utils/ciphers.js'

export default function WikiCard({ article, variant }) {
    const enc = getEncryptedConfig(article.slug)
    const isLocked = Boolean(enc) && !isArticleUnlocked(article.slug) && !getClearArchiveMode()

    const snippetText = isLocked
        ? encryptSnippetOrganic(segmentsToRawText(article.cardDescription).slice(0, 150), enc, article.slug)
        : null

    return (
        <div className={`grid-block-${variant}`} data-id={article.id}>
            <ScrambleLink to={`/article/${article.slug}`}>{article.cardName}</ScrambleLink>
            <p className={isLocked ? 'block-desc encrypted-body-text' : 'block-desc'}>
                {isLocked ? snippetText : <RichText segments={article.cardDescription} />}
            </p>
        </div>
    )
}
