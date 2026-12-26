import RichText from './RichText.jsx'
import ScrambleLink from './ScrambleLink.jsx'
import { assetUrl, isArchivalImageAllowed } from '../utils/asset.js'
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

    const showImage = isArchivalImageAllowed(article.cardImage)

    return (
        <div className={`grid-block-${variant}`} data-id={article.id}>
            <ScrambleLink to={`/article/${article.slug}`}>{article.cardName}</ScrambleLink>
            <div className="block-desc-img">
                <span className={isLocked ? 'block-desc encrypted-body-text' : 'block-desc'}>
                    {isLocked ? snippetText : <RichText segments={article.cardDescription} />}
                </span>
                {showImage && (
                    <img src={assetUrl(article.cardImage)} alt={article.cardName} className="block-img" />
                )}
            </div>
        </div>
    )
}
