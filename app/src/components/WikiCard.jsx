import { Link } from 'react-router-dom'
import RichText from './RichText.jsx'
import { assetUrl } from '../utils/asset.js'
import { getEncryptedConfig, isArticleUnlocked, getClearArchiveMode } from '../data/argNetwork.js'
import { encryptTextBySpec, segmentsToRawText } from '../utils/ciphers.js'

export default function WikiCard({ article, variant }) {
    const enc = getEncryptedConfig(article.slug)
    const isLocked = Boolean(enc) && !isArticleUnlocked(article.slug) && !getClearArchiveMode()

    const snippetText = isLocked
        ? encryptTextBySpec(segmentsToRawText(article.cardDescription).slice(0, 140), enc.cipherType, enc.cipherParam)
        : null

    return (
        <div className={`grid-block-${variant}${isLocked ? ' grid-block-locked' : ''}`} data-id={article.id}>
            <div className="card-header-row">
                <Link to={`/article/${article.slug}`}>{article.cardName}</Link>
                {enc && (
                    <span className={isLocked ? 'card-lock-badge locked' : 'card-lock-badge unlocked'}>
                        {isLocked ? '🔒 ЗАШИФРОВАНО' : '🔓 ВІДКРИТО'}
                    </span>
                )}
            </div>
            <div className="block-desc-img">
                <span className={isLocked ? 'block-desc encrypted-body-text' : 'block-desc'}>
                    {isLocked ? snippetText : <RichText segments={article.cardDescription} />}
                </span>
                {article.cardImage && (
                    <img src={assetUrl(article.cardImage)} alt={article.cardName} className="block-img" />
                )}
            </div>
        </div>
    )
}
