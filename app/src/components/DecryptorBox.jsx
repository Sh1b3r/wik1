import { useState } from 'react'
import { Link } from 'react-router-dom'
import { tryUnlockArticle } from '../data/argNetwork.js'
import { getSelfEncodedCipherName } from '../utils/ciphers.js'
import { shouldResistClick } from '../utils/friction.js'

export default function DecryptorBox({ config, onUnlocked }) {
    const [keyInput, setKeyInput] = useState('')
    const [mismatch, setMismatch] = useState(false)
    const [rewardMsg, setRewardMsg] = useState('')

    const selfEncodedSig = getSelfEncodedCipherName(config.cipherType, config.cipherParam)

    const handleSubmit = (e) => {
        e.preventDefault()
        if (shouldResistClick(`decryptor-submit-${config.slug}`, { maxClicks: 3 })) {
            return
        }
        const result = tryUnlockArticle(config.slug, keyInput)
        if (!result.ok) {
            setMismatch(true)
            setRewardMsg('')
            return
        }
        setMismatch(false)
        if (result.rewardKey) {
            setRewardMsg(`${result.rewardKey.id} // ${result.rewardKey.token}`)
        }
        if (onUnlocked) {
            onUnlocked(result.rewardKey || null, result.unlockedClusterSlugs || [])
        }
    }

    return (
        <div className="decryptor-inline-bar">
            <form className="decryptor-inline-form" onSubmit={handleSubmit}>
                <Link
                    to="/terminal"
                    className="decryptor-sig-emblem"
                    title="Підпис шифру — відкрити Дешифратор"
                >
                    {selfEncodedSig}
                </Link>
                <input
                    id={`rev-key-${config.slug}`}
                    type="text"
                    className="retro-input decryptor-input"
                    placeholder="Введіть знайдене слово…"
                    value={keyInput}
                    onChange={(e) => {
                        setKeyInput(e.target.value)
                        if (mismatch) setMismatch(false)
                    }}
                    autoComplete="off"
                />
                <button type="submit" className="retro-btn">[ Відкрити ↵ ]</button>
                <Link to="/terminal" className="decryptor-help-link">[ Дешифратор ]</Link>
                {mismatch && <span className="decryptor-error-quiet">Не підійшло</span>}
            </form>
            {rewardMsg && <div className="decryptor-reward-quiet">{rewardMsg}</div>}
        </div>
    )
}
