import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getSelfEncodedCipherName } from '../utils/ciphers.js'
import { scrambleText, checkPrefersReducedMotion } from '../utils/anomaly.js'
import { localizeKeyWord } from '../utils/localeDrift.js'

const CLUE_PROGRESS_KEY = 'wiki_arg_clue_progress_v1'

function loadClueProgress() {
    if (typeof window === 'undefined') return {}
    try {
        const raw = window.localStorage.getItem(CLUE_PROGRESS_KEY)
        const parsed = raw ? JSON.parse(raw) : {}
        return parsed && typeof parsed === 'object' ? parsed : {}
    } catch {
        return {}
    }
}

function saveClueStage(clueId, stage) {
    if (typeof window === 'undefined') return
    try {
        const all = loadClueProgress()
        all[clueId] = stage
        window.localStorage.setItem(CLUE_PROGRESS_KEY, JSON.stringify(all))
    } catch {
        // ignore storage errors
    }
}

function normalizeMatch(value) {
    return String(value || '')
        .toLowerCase()
        .replace(/[^a-z0-9а-яіїєґ]+/g, '')
        .trim()
}

function ClueChipItem({ clue }) {
    const chain = clue.clueChain || []
    const [stage, setStage] = useState(() => {
        const saved = loadClueProgress()[clue.clueId]
        if (typeof saved === 'number' && saved >= 0 && saved <= chain.length) {
            return saved
        }
        return 0
    })
    const [inputOpen, setInputOpen] = useState(false)
    const [guess, setGuess] = useState('')
    const [mismatch, setMismatch] = useState(false)
    const [displayText, setDisplayText] = useState(() =>
        chain[Math.min(stage, Math.max(0, chain.length - 1))]?.encoded || ''
    )

    useEffect(() => {
        const saved = loadClueProgress()[clue.clueId]
        const nextStage = (typeof saved === 'number' && saved >= 0 && saved <= chain.length) ? saved : 0
        setStage(nextStage)
        setInputOpen(false)
        setGuess('')
        setMismatch(false)
        setDisplayText(chain[Math.min(nextStage, Math.max(0, chain.length - 1))]?.encoded || '')
    }, [clue.clueId, chain.length])

    if (chain.length === 0) return null

    const fullyDecoded = stage >= chain.length
    const activeFrag = fullyDecoded ? null : chain[stage]

    const animateText = (target) => {
        if (checkPrefersReducedMotion()) {
            setDisplayText(target)
            return
        }
        const start = performance.now()
        const duration = 340
        const tick = (now) => {
            const p = Math.min((now - start) / duration, 1)
            if (p >= 1) {
                setDisplayText(target)
                return
            }
            setDisplayText(scrambleText(target, p))
            requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
    }

    const handleSubmit = (e) => {
        e.preventDefault()
        if (!activeFrag) return
        const normGuess = normalizeMatch(guess)
        const normExpected = normalizeMatch(activeFrag.expected)
        if (!normGuess || normGuess !== normExpected) {
            setMismatch(true)
            return
        }

        const nextStage = stage + 1
        setStage(nextStage)
        saveClueStage(clue.clueId, nextStage)
        setGuess('')
        setMismatch(false)

        if (nextStage < chain.length) {
            animateText(chain[nextStage].encoded)
        } else {
            setInputOpen(false)
        }
    }

    if (fullyDecoded && clue.clueNote) {
        const displayWord = clue.keyTranslations
            ? localizeKeyWord(clue.keyTranslations, clue.clueId)
            : clue.clueNote.word
        return (
            <div className="marginalia-quiet-note clue-note-revealed">
                <p className="clue-witness-sentence">
                    {clue.clueNote.before}
                    <span className="subtle-key-word">{displayWord}</span>
                    {clue.clueNote.after}
                </p>
            </div>
        )
    }

    const pips = '●'.repeat(stage + 1) + '○'.repeat(Math.max(0, chain.length - (stage + 1)))
    const selfSig = getSelfEncodedCipherName(activeFrag.cipherType, activeFrag.cipherParam)

    return (
        <div className="marginalia-quiet-note">
            <div className="clue-chip-row">
                <button
                    type="button"
                    className="clue-chip"
                    onClick={() => setInputOpen((v) => !v)}
                    title="Натисніть, щоб ввести розшифрований текст"
                >
                    <span className="clue-chip-text">{displayText || activeFrag.encoded}</span>
                    <span className="chip-pips" aria-hidden="true">{pips}</span>
                </button>
                <span className="clue-self-sig" title="Підпис шифру (закодований ним самим)">{selfSig}</span>
                <Link
                    to={`/terminal?input=${encodeURIComponent(activeFrag.encoded)}`}
                    className="chip-send-link"
                    title="Відкрити у Дешифраторі"
                    aria-label="Відкрити у Дешифраторі"
                >
                    [⧉]
                </Link>
            </div>
            {inputOpen && (
                <form className="clue-inline-form" onSubmit={handleSubmit}>
                    <input
                        type="text"
                        className="retro-input clue-inline-input"
                        placeholder="Введіть розшифрований текст…"
                        value={guess}
                        onChange={(e) => {
                            setGuess(e.target.value)
                            if (mismatch) setMismatch(false)
                        }}
                        autoComplete="off"
                    />
                    <button type="submit" className="retro-btn">[ Перевірити ↵ ]</button>
                    {mismatch && (
                        <span className="decryptor-error-quiet">
                            Не збігається — спробуйте Дешифратор [⧉]
                        </span>
                    )}
                </form>
            )}
        </div>
    )
}

export default function ClueMarginalia({ clues }) {
    if (!Array.isArray(clues) || clues.length === 0) return null

    return (
        <section className="marginalia-container" aria-label="···">
            {clues.map((clue) => (
                <ClueChipItem key={clue.clueId} clue={clue} />
            ))}
        </section>
    )
}
