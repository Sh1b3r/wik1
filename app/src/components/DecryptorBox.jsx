import { useState } from 'react'
import { Link } from 'react-router-dom'
import { tryUnlockArticle, getCollectedSectorKeys, SECTOR_KEYS } from '../data/argNetwork.js'

export default function DecryptorBox({ config, onUnlocked }) {
    const [keyInput, setKeyInput] = useState('')
    const [error, setError] = useState('')
    const [rewardMsg, setRewardMsg] = useState('')

    const handleSubmit = (e) => {
        e.preventDefault()
        const result = tryUnlockArticle(config.slug, keyInput)
        if (!result.ok) {
            setError('ПОМИЛКА КЛЮЧА: спробуйте розшифрувати підказку у Дешифраторі.')
            setRewardMsg('')
            return
        }
        setError('')
        if (result.rewardKey) {
            setRewardMsg(`★ ОТРИМАНО КЛЮЧ СЕКТОРА: ${result.rewardKey.id} (${result.rewardKey.token})`)
        }
        if (onUnlocked) {
            onUnlocked(result.rewardKey || null)
        }
    }

    const keysCount = getCollectedSectorKeys().length

    return (
        <fieldset className="decryptor-box">
            <legend className="decryptor-legend">
                [ ЗАШИФРОВАНИЙ ЗАПИС · {config.sector} · {config.cipherLabel} ]
            </legend>

            {config.tier === 'keystone' && (
                <div className="decryptor-keystone-badge">
                    ★ КЛЮЧОВИЙ ЗАПИС СЕКТОРА — розшифрування відкриє ключ для /sec-00
                </div>
            )}

            <p className="decryptor-desc">
                Текст нижче пошкоджено або зашифровано за алгоритмом <b>{config.cipherLabel}</b>.
                Підказка з ключем захована в іншій статті архіву у вигляді перехопленої маргіналії.
            </p>

            <form className="decryptor-form" onSubmit={handleSubmit}>
                <label htmlFor={`decrypt-input-${config.slug}`} className="decryptor-label">
                    КЛЮЧ РОЗШИФРУВАННЯ:
                </label>
                <input
                    id={`decrypt-input-${config.slug}`}
                    type="text"
                    className="retro-input decryptor-input"
                    placeholder="Введіть ключ..."
                    value={keyInput}
                    onChange={(e) => {
                        setKeyInput(e.target.value)
                        if (error) setError('')
                    }}
                    autoComplete="off"
                />
                <button type="submit" className="retro-btn decryptor-submit">
                    [ РОЗШИФРУВАТИ ]
                </button>
            </form>

            {error && <div className="decryptor-error">{error}</div>}
            {rewardMsg && <div className="decryptor-success">{rewardMsg}</div>}

            <div className="decryptor-footer">
                <span>Зібрано ключів секторів: <b>{keysCount} / {SECTOR_KEYS.length}</b></span>
                <span className="retro-pipe">|</span>
                <Link to="/terminal">Відкрити Універсальний Дешифратор і мапу ARG →</Link>
            </div>
        </fieldset>
    )
}
