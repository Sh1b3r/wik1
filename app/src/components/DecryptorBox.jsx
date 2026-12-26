import { useState } from 'react'
import { Link } from 'react-router-dom'
import { tryUnlockArticle } from '../data/argNetwork.js'
import { shouldResistClick } from '../utils/friction.js'

export default function DecryptorBox({ config, onUnlocked }) {
    const [keyInput, setKeyInput] = useState('')
    const [error, setError] = useState('')
    const [rewardMsg, setRewardMsg] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        if (shouldResistClick(`decryptor-submit-${config.slug}`, { maxClicks: 3 })) {
            return
        }
        const result = tryUnlockArticle(config.slug, keyInput)
        if (!result.ok) {
            setError('Невідповідний ключ.')
            setRewardMsg('')
            return
        }
        setError('')
        if (result.rewardKey) {
            setRewardMsg(`Зафіксовано фрагмент: ${result.rewardKey.id} // ${result.rewardKey.token}`)
        }
        if (onUnlocked) {
            onUnlocked(result.rewardKey || null)
        }
    }

    return (
        <div className="decryptor-inline-bar">
            <form className="decryptor-inline-form" onSubmit={handleSubmit}>
                <label htmlFor={`rev-key-${config.slug}`} className="decryptor-label">
                    Ключ ревізії:
                </label>
                <input
                    id={`rev-key-${config.slug}`}
                    type="text"
                    className="retro-input decryptor-input"
                    placeholder="..."
                    value={keyInput}
                    onChange={(e) => {
                        setKeyInput(e.target.value)
                        if (error) setError('')
                    }}
                    autoComplete="off"
                />
                <button type="submit" className="retro-btn">[ OK ]</button>
                <Link to="/terminal" className="decryptor-help-link" title="Термінал">[ ? ]</Link>
            </form>
            {error && <div className="decryptor-error-quiet">{error}</div>}
            {rewardMsg && <div className="decryptor-reward-quiet">{rewardMsg}</div>}
        </div>
    )
}
