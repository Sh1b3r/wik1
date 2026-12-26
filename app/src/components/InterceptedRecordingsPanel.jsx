import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    PREEXISTING_INTERCEPTS,
    clearInterceptRecordings,
    deleteInterceptRecording,
    loadInterceptRecordings,
} from '../utils/voiceArchive.js'
import { playSyntheticIntercept } from '../utils/radioSynth.js'
import { getDetectedLocaleCode } from '../utils/localeDrift.js'

export default function InterceptedRecordingsPanel() {
    const [audioLang, setAudioLang] = useState(() => (getDetectedLocaleCode() === 'en' ? 'en' : 'ru'))
    const [recordings, setRecordings] = useState([])
    const [audioUrls, setAudioUrls] = useState({})
    const [playingId, setPlayingId] = useState(null)
    const stopRef = useRef(null)

    const refreshList = async () => {
        const list = await loadInterceptRecordings()
        setRecordings(list)
    }

    useEffect(() => {
        refreshList()
    }, [])

    useEffect(() => {
        const nextUrls = {}
        for (const item of recordings) {
            if (item.blob instanceof Blob) {
                try {
                    nextUrls[item.id] = URL.createObjectURL(item.blob)
                } catch {
                    // ignore
                }
            }
        }
        setAudioUrls(nextUrls)
        return () => {
            Object.values(nextUrls).forEach((url) => {
                try { URL.revokeObjectURL(url) } catch { /* ignore */ }
            })
        }
    }, [recordings])

    useEffect(() => {
        return () => {
            if (stopRef.current) {
                stopRef.current()
                stopRef.current = null
            }
        }
    }, [])

    const toggleSynthetic = (id, presetIndex) => {
        if (stopRef.current) {
            stopRef.current()
            stopRef.current = null
        }
        if (playingId === id) {
            setPlayingId(null)
            return
        }
        setPlayingId(id)
        stopRef.current = playSyntheticIntercept(presetIndex, {
            onEnded: () => {
                setPlayingId(null)
                stopRef.current = null
            },
        })
    }

    const handleDeleteOne = async (id) => {
        if (playingId === id && stopRef.current) {
            stopRef.current()
            stopRef.current = null
            setPlayingId(null)
        }
        await deleteInterceptRecording(id)
        setRecordings((prev) => prev.filter((r) => r.id !== id))
    }

    const handleClear = async () => {
        if (stopRef.current) {
            stopRef.current()
            stopRef.current = null
        }
        setPlayingId(null)
        await clearInterceptRecordings()
        setRecordings([])
    }

    return (
        <section className="intercepts-panel" aria-label="Перехоплені записи">
            <div className="intercepts-header-row">
                <span className="intercepts-kicker">0000.00 kHz // ЗАГАЛЬНОЕФІРНИЙ РЕЄСТР</span>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                        type="button"
                        className={audioLang === 'ru' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setAudioLang('ru')}
                    >
                        [ RU ]
                    </button>
                    <button
                        type="button"
                        className={audioLang === 'en' ? 'retro-btn active' : 'retro-btn'}
                        onClick={() => setAudioLang('en')}
                    >
                        [ EN ]
                    </button>
                    <Link to="/frequency" className="retro-btn intercepts-freq-link">
                        [ ⌁ ВІДКРИТИ ЧАСТОТУ ]
                    </Link>
                </div>
            </div>

            {recordings.length > 0 && (
                <div className="intercepts-list">
                    {recordings.map((rec, idx) => {
                        const num = String(PREEXISTING_INTERCEPTS.length + recordings.length - idx).padStart(2, '0')
                        const url = audioUrls[rec.id]
                        return (
                            <article key={rec.id} className="intercept-card user-capture">
                                <div className="intercept-meta-row">
                                    <strong>ПЕРЕХОПЛЕННЯ #{num}</strong>
                                    <span>{rec.frequency || '0000.00 kHz'}</span>
                                    <span>{rec.mode === 'voice' ? 'LIVE VOICE' : 'CW'}</span>
                                    <span>{rec.durationSec ? `${rec.durationSec.toFixed(1)}s` : '—'}</span>
                                    <span className="intercept-stamp">00:61 // {rec.sessionId || 'СЕСІЯ'}</span>
                                    <button
                                        type="button"
                                        className="quiet-link-btn intercept-del-btn"
                                        title="Видалити запис"
                                        onClick={() => handleDeleteOne(rec.id)}
                                    >
                                        [ ✕ ]
                                    </button>
                                </div>
                                {rec.callText && (
                                    <p className="intercept-transcript">«{rec.callText}»</p>
                                )}
                                {url ? (
                                    <audio controls preload="metadata" src={url} className="intercept-audio" />
                                ) : (
                                    <button
                                        type="button"
                                        className="retro-btn"
                                        onClick={() => toggleSynthetic(rec.id, rec.mode === 'voice' ? 0 : 1)}
                                    >
                                        {playingId === rec.id ? '[ ■ ЗУПИНИТИ ]' : '[ ▶ ПРОСЛУХАТИ СИГНАЛ ]'}
                                    </button>
                                )}
                            </article>
                        )
                    })}
                </div>
            )}

            <div className="intercepts-list">
                {PREEXISTING_INTERCEPTS.map((item) => {
                    const dur = audioLang === 'en' ? item.durationSecEn : item.durationSecRu
                    const transcript = audioLang === 'en' ? item.transcriptEn : item.transcriptRu
                    const path = audioLang === 'en' ? item.audioPathEn : item.audioPathRu
                    return (
                        <article key={item.id} className="intercept-card">
                            <div className="intercept-meta-row">
                                <strong>{item.code}</strong>
                                <span>{item.frequency}</span>
                                <span>{item.mode}</span>
                                <span>{dur.toFixed(1)}s</span>
                                <span className="intercept-stamp">{item.stamp}</span>
                            </div>
                            <p className="intercept-transcript">{transcript}</p>
                            {path ? (
                                <audio
                                    key={`${item.id}-${audioLang}`}
                                    controls
                                    preload="metadata"
                                    src={`${import.meta.env.BASE_URL}${path}`}
                                    className="intercept-audio"
                                />
                            ) : (
                                <button
                                    type="button"
                                    className="retro-btn"
                                    onClick={() => toggleSynthetic(item.id, item.presetIndex)}
                                >
                                    {playingId === item.id ? '[ ■ ЗУПИНИТИ ]' : '[ ▶ ПРОСЛУХАТИ ]'}
                                </button>
                            )}
                        </article>
                    )
                })}
            </div>

            {recordings.length > 0 && (
                <div className="intercepts-footer-note">
                    <span>
                        {recordings.some((r) => r.mode === 'voice')
                            ? 'У цьому реєстрі зафіксовано ваш живий голос серед інших викликів.'
                            : 'У цьому реєстрі збережено ваші локальні сигнали серед інших викликів.'}
                    </span>
                    <button type="button" className="quiet-link-btn" onClick={handleClear}>
                        [ ∅ очистити локальні записи ]
                    </button>
                </div>
            )}
        </section>
    )
}
