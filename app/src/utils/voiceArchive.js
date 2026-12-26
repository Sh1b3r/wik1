// Локальне сховище перехоплених передач (IndexedDB + дзеркальний fallback у localStorage)
// + процедурний генератор короткохвильових WAV-записів (CW Морзе + ефірний шум).

const DB_NAME = 'wiki_intercepts_db'
const DB_VERSION = 1
const STORE_NAME = 'recordings'
const META_KEY = 'wiki_intercepts_meta_v1'
const AUDIO_LANG_KEY = 'wiki_arg_audio_lang_v1'
const MAX_LOCAL_ITEMS = 20

export function getPreferredAudioLang() {
    if (typeof window === 'undefined') return 'uk'
    try {
        const saved = window.localStorage.getItem(AUDIO_LANG_KEY)
        if (saved === 'uk' || saved === 'ru' || saved === 'en') return saved
        const nav = (window.navigator?.language || 'uk').toLowerCase()
        if (nav.startsWith('en')) return 'en'
        if (nav.startsWith('ru')) return 'ru'
        return 'uk'
    } catch {
        return 'uk'
    }
}

export function setPreferredAudioLang(lang) {
    if (typeof window === 'undefined') return
    if (lang !== 'uk' && lang !== 'ru' && lang !== 'en') return
    try {
        window.localStorage.setItem(AUDIO_LANG_KEY, lang)
    } catch {
        // ignore storage failures
    }
}

const MORSE_TABLE = {
    A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
    G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
    M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
    S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
    Y: '-.--', Z: '--..',
    0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
    5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
    '.': '.-.-.-', '-': '-....-',
}

export const PREEXISTING_INTERCEPTS = [
    {
        id: 'pre-01',
        code: 'ПЕРЕХОПЛЕННЯ #01',
        stamp: '00:61 // 1998',
        frequency: '0000.00 kHz',
        mode: 'VOICE',
        durationSecUk: 10.3,
        durationSecRu: 9.3,
        durationSecEn: 8.3,
        presetIndex: 0,
        audioPathUk: 'audio/intercept-01-uk.mp3',
        audioPathRu: 'audio/intercept-01-ru.mp3',
        audioPathEn: 'audio/intercept-01-en.mp3',
        transcriptUk: '«Хто-небудь на зв’язку? Алло! Я не знаю, хто відкрив цю сторінку. Тут лише перешкоди й…»',
        transcriptRu: '«Кто-нибудь на связи? Алло! Я не знаю, кто открыл эту страницу… здесь только помехи и…»',
        transcriptEn: '“Is anyone on this channel? Hello? I don’t know who opened this page… there’s only static and…”',
    },
    {
        id: 'pre-02',
        code: 'ПЕРЕХОПЛЕННЯ #02',
        stamp: '32.13.1999',
        frequency: '4625.00 kHz',
        mode: 'CW+VOICE',
        durationSecUk: 11.2,
        durationSecRu: 11.7,
        durationSecEn: 10.7,
        presetIndex: 1,
        audioPathUk: 'audio/intercept-02-uk.mp3',
        audioPathRu: 'audio/intercept-02-ru.mp3',
        audioPathEn: 'audio/intercept-02-en.mp3',
        transcriptUk: '... --- ... / «Нуль. Нуль. Нуль. Автора немає. Продовжуйте читати.»',
        transcriptRu: '... --- ... / «Ноль. Ноль. Ноль. Автора нет. Продолжайте читать.»',
        transcriptEn: '... --- ... / “Zero. Zero. Zero. No creator found. Keep reading.”',
    },
    {
        id: 'pre-03',
        code: 'ПЕРЕХОПЛЕННЯ #03',
        stamp: '4625.000 // ∞',
        frequency: '0000.00 kHz',
        mode: 'VOICE',
        durationSecUk: 8.6,
        durationSecRu: 8.4,
        durationSecEn: 8.1,
        presetIndex: 2,
        audioPathUk: 'audio/intercept-03-uk.mp3',
        audioPathRu: 'audio/intercept-03-ru.mp3',
        audioPathEn: 'audio/intercept-03-en.mp3',
        transcriptUk: '«Я думала, це звичайна вікіпедія. Але коли я натиснула передати, відповідь уже чекала всередині.»',
        transcriptRu: '«Я думала, это обычная википедия. Но когда я нажала «передать», ответ уже ждал внутри.»',
        transcriptEn: '“I thought it was just an ordinary wiki. When I pressed transmit, the reply was already waiting inside.”',
    },
]

function writeString(view, offset, str) {
    for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i))
    }
}

export function createMorseWavBlob(text = 'SOS') {
    const sampleRate = 8000
    const dotSamples = Math.floor(sampleRate * 0.085)
    const raw = String(text || 'SOS').toUpperCase().slice(0, 28)

    // Якщо користувач увів самі крапки/тире — використовуємо напряму
    const morsePattern = /^[.\-\s/]+$/.test(raw.trim())
        ? raw.trim()
        : raw
            .split(/\s+/)
            .map((word) =>
                word
                    .split('')
                    .map((ch) => MORSE_TABLE[ch] || '')
                    .filter(Boolean)
                    .join(' ')
            )
            .filter(Boolean)
            .join(' / ') || '... --- ...'

    const tonePlan = []
    for (const ch of morsePattern) {
        if (ch === '.') {
            tonePlan.push({ on: true, len: dotSamples })
            tonePlan.push({ on: false, len: dotSamples })
        } else if (ch === '-') {
            tonePlan.push({ on: true, len: dotSamples * 3 })
            tonePlan.push({ on: false, len: dotSamples })
        } else if (ch === '/') {
            tonePlan.push({ on: false, len: dotSamples * 4 })
        } else {
            tonePlan.push({ on: false, len: dotSamples * 2 })
        }
    }

    const leadSamples = Math.floor(sampleRate * 0.35)
    const tailSamples = Math.floor(sampleRate * 0.45)
    const totalBody = Math.min(
        sampleRate * 7,
        tonePlan.reduce((sum, seg) => sum + seg.len, 0)
    )
    const totalSamples = leadSamples + totalBody + tailSamples
    const buffer = new ArrayBuffer(44 + totalSamples * 2)
    const view = new DataView(buffer)

    writeString(view, 0, 'RIFF')
    view.setUint32(4, 36 + totalSamples * 2, true)
    writeString(view, 8, 'WAVE')
    writeString(view, 12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(view, 36, 'data')
    view.setUint32(40, totalSamples * 2, true)

    let sampleIdx = 0
    let lp = 0
    const writeSample = (toneOn, segPos, segLen) => {
        if (sampleIdx >= totalSamples) return
        const white = (Math.random() * 2 - 1) * 0.14
        lp = lp * 0.72 + white * 0.28
        let val = lp * 0.9
        if (toneOn) {
            const fade = Math.min(1, segPos / 48, (segLen - segPos) / 48)
            val += Math.sin((2 * Math.PI * 680 * sampleIdx) / sampleRate) * 0.42 * fade
        }
        const clamped = Math.max(-1, Math.min(1, val))
        view.setInt16(44 + sampleIdx * 2, clamped * 0x7fff, true)
        sampleIdx++
    }

    for (let i = 0; i < leadSamples; i++) writeSample(false, i, leadSamples)
    for (const seg of tonePlan) {
        if (sampleIdx >= leadSamples + totalBody) break
        for (let i = 0; i < seg.len; i++) {
            writeSample(seg.on, i, seg.len)
        }
    }
    while (sampleIdx < totalSamples) {
        writeSample(false, 0, tailSamples)
    }

    return new Blob([buffer], { type: 'audio/wav' })
}

function openDb() {
    return new Promise((resolve, reject) => {
        if (typeof indexedDB === 'undefined') {
            reject(new Error('IndexedDB unavailable'))
            return
        }
        try {
            const req = indexedDB.open(DB_NAME, DB_VERSION)
            req.onupgradeneeded = () => {
                const db = req.result
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    db.createObjectStore(STORE_NAME, { keyPath: 'id' })
                }
            }
            req.onsuccess = () => resolve(req.result)
            req.onerror = () => reject(req.error || new Error('IndexedDB open error'))
        } catch (err) {
            reject(err)
        }
    })
}

function readMetaFallback() {
    if (typeof window === 'undefined') return []
    try {
        const raw = window.localStorage.getItem(META_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

function writeMetaFallback(list) {
    if (typeof window === 'undefined') return
    try {
        window.localStorage.setItem(META_KEY, JSON.stringify(list.slice(0, MAX_LOCAL_ITEMS)))
    } catch {
        // ignore storage quota errors
    }
}

export async function saveInterceptRecording({
    blob = null,
    durationSec = 2.5,
    mode = 'telegraph',
    callText = '',
    frequency = '0000.00 kHz',
    sessionId = 'OBS-1998-0000',
    mimeType = 'audio/wav',
} = {}) {
    const id = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const meta = {
        id,
        createdAt: new Date().toISOString(),
        durationSec: Math.max(0.5, Number(durationSec) || 2.5),
        mode: mode === 'voice' ? 'voice' : 'telegraph',
        callText: String(callText || '').trim().slice(0, 120),
        frequency,
        sessionId,
        mimeType: mimeType || blob?.type || 'audio/wav',
    }

    const existingMeta = readMetaFallback()
    writeMetaFallback([meta, ...existingMeta.filter((m) => m.id !== id)])

    try {
        const db = await openDb()
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite')
            const store = tx.objectStore(STORE_NAME)
            store.put({ ...meta, blob: blob || null })
            tx.oncomplete = () => resolve()
            tx.onerror = () => reject(tx.error)
        })
        db.close()
    } catch {
        // Graceful fallback: metadata already persisted in localStorage
    }

    return { ...meta, blob: blob || null }
}

export async function loadInterceptRecordings() {
    const metaList = readMetaFallback()
    try {
        const db = await openDb()
        const rows = await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readonly')
            const store = tx.objectStore(STORE_NAME)
            const req = store.getAll()
            req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : [])
            req.onerror = () => reject(req.error)
        })
        db.close()

        if (rows.length > 0) {
            const merged = new Map()
            for (const row of rows) merged.set(row.id, row)
            for (const m of metaList) {
                if (!merged.has(m.id)) merged.set(m.id, { ...m, blob: null })
            }
            return Array.from(merged.values()).sort((a, b) =>
                String(b.createdAt || '').localeCompare(String(a.createdAt || ''))
            )
        }
    } catch {
        // fall through to localStorage metadata
    }

    return metaList
        .map((m) => ({ ...m, blob: null }))
        .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')))
}

export function createIncomingResponseWavBlob() {
    const sampleRate = 16000
    const durationSec = 8.5
    const totalSamples = Math.floor(sampleRate * durationSec)
    const buffer = new ArrayBuffer(44 + totalSamples * 2)
    const view = new DataView(buffer)

    writeString(view, 0, 'RIFF')
    view.setUint32(4, 36 + totalSamples * 2, true)
    writeString(view, 8, 'WAVE')
    writeString(view, 12, 'fmt ')
    view.setUint32(16, 16, true)
    view.setUint16(20, 1, true)
    view.setUint16(22, 1, true)
    view.setUint32(24, sampleRate, true)
    view.setUint32(28, sampleRate * 2, true)
    view.setUint16(32, 2, true)
    view.setUint16(34, 16, true)
    writeString(view, 36, 'data')
    view.setUint32(40, totalSamples * 2, true)

    // Формантні склади для впізнаваного «примарного голосу» крізь короткохвильовий шум
    const syllables = [
        { t: 0.85, d: 0.24, p: 118, f1: 420, f2: 1180 },
        { t: 1.14, d: 0.20, p: 114, f1: 540, f2: 1620 },
        { t: 1.38, d: 0.30, p: 108, f1: 360, f2: 960 },
        { t: 1.72, d: 0.26, p: 104, f1: 680, f2: 1240 },
        { t: 2.35, d: 0.22, p: 116, f1: 320, f2: 2050 },
        { t: 2.62, d: 0.28, p: 112, f1: 720, f2: 1120 },
        { t: 2.94, d: 0.24, p: 106, f1: 480, f2: 1750 },
        { t: 3.22, d: 0.20, p: 102, f1: 340, f2: 920 },
        { t: 3.46, d: 0.34, p: 99,  f1: 580, f2: 1420 },
        { t: 4.30, d: 0.22, p: 122, f1: 640, f2: 1280 },
        { t: 4.58, d: 0.26, p: 115, f1: 380, f2: 1890 },
        { t: 4.88, d: 0.24, p: 110, f1: 460, f2: 1040 },
        { t: 5.16, d: 0.32, p: 105, f1: 740, f2: 1360 },
        { t: 5.52, d: 0.26, p: 101, f1: 350, f2: 880 },
        { t: 6.20, d: 0.25, p: 116, f1: 440, f2: 1680 },
        { t: 6.50, d: 0.28, p: 109, f1: 620, f2: 1180 },
        { t: 6.84, d: 0.24, p: 104, f1: 330, f2: 940 },
        { t: 7.12, d: 0.48, p: 98,  f1: 490, f2: 1280 },
    ]

    let phaseDrop = 0
    let phaseGlot = 0
    let phaseCarr = 0
    let noiseLp = 0
    let res1 = 0, vel1 = 0
    let res2 = 0, vel2 = 0

    for (let i = 0; i < totalSamples; i++) {
        const t = i / sampleRate
        let sample = 0

        if (t < 0.25) {
            // 0.00–0.25s: squelch + падіння тону реле 1240 -> 310 Hz
            const dropFreq = 1240 - (1240 - 310) * (t / 0.25)
            phaseDrop += (2 * Math.PI * dropFreq) / sampleRate
            const env = Math.sin((Math.PI * t) / 0.25)
            const sqNoise = (Math.random() * 2 - 1) * 0.28
            sample = (Math.sin(phaseDrop) * 0.48 + sqNoise) * env
        } else if (t < 0.65) {
            // 0.25–0.65s: коротка тиша 0.4s
            sample = 0
        } else {
            const fadeIn = Math.min(1, (t - 0.65) / 0.15)
            const fadeOut = Math.min(1, (durationSec - t) / 0.55)
            const masterEnv = fadeIn * fadeOut

            // Короткохвильовий шум (м'який фільтрований)
            const white = (Math.random() * 2 - 1) * 0.26
            noiseLp = noiseLp * 0.78 + white * 0.22
            sample += noiseLp * 0.65

            // Низька несуча 108 Hz (звук радіолінії)
            const cFreq = 108 - ((t - 0.65) / durationSec) * 6
            phaseCarr += (2 * Math.PI * cFreq) / sampleRate
            sample += Math.sin(phaseCarr) * 0.14

            // Формантні «склади» голосу
            for (let s = 0; s < syllables.length; s++) {
                const syl = syllables[s]
                if (t >= syl.t && t < syl.t + syl.d) {
                    const local = (t - syl.t) / syl.d
                    const env = Math.sin(Math.PI * local)
                    const pitch = syl.p * (1 - 0.05 * local)
                    phaseGlot += (2 * Math.PI * pitch) / sampleRate
                    // Багатий гармоніками глотальний імпульс
                    const glot = ((phaseGlot / (2 * Math.PI)) % 1) * 2 - 1

                    const w1 = (2 * Math.PI * syl.f1) / sampleRate
                    const w2 = (2 * Math.PI * syl.f2) / sampleRate
                    vel1 = vel1 * 0.94 + (glot - res1) * w1 * w1
                    res1 += vel1
                    vel2 = vel2 * 0.93 + (glot - res2) * w2 * w2
                    res2 += vel2

                    sample += (res1 * 0.28 + res2 * 0.20) * env * 1.45
                    break
                }
            }

            // Тихий фінальний сигнал відбою 740 Hz
            if (t > 7.85 && t < 8.28) {
                const endToneEnv = Math.sin((Math.PI * (t - 7.85)) / 0.43)
                sample += Math.sin(2 * Math.PI * 740 * t) * 0.25 * endToneEnv
            }

            sample *= masterEnv
        }

        const clamped = Math.max(-1, Math.min(1, sample))
        view.setInt16(44 + i * 2, clamped * 0x7fff, true)
    }

    return new Blob([buffer], { type: 'audio/wav' })
}

export async function deleteInterceptRecording(id) {
    if (!id) return
    const filtered = readMetaFallback().filter((m) => m.id !== id)
    writeMetaFallback(filtered)
    try {
        const db = await openDb()
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite')
            tx.objectStore(STORE_NAME).delete(id)
            tx.oncomplete = () => resolve()
            tx.onerror = () => reject(tx.error)
        })
        db.close()
    } catch {
        // ignore
    }
}

export async function clearInterceptRecordings() {
    writeMetaFallback([])
    try {
        const db = await openDb()
        await new Promise((resolve, reject) => {
            const tx = db.transaction(STORE_NAME, 'readwrite')
            tx.objectStore(STORE_NAME).clear()
            tx.oncomplete = () => resolve()
            tx.onerror = () => reject(tx.error)
        })
        db.close()
    } catch {
        // ignore
    }
}
