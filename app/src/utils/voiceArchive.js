// Локальне сховище перехоплених передач (IndexedDB + дзеркальний fallback у localStorage)
// + процедурний генератор короткохвильових WAV-записів (CW Морзе + ефірний шум).

const DB_NAME = 'wiki_intercepts_db'
const DB_VERSION = 1
const STORE_NAME = 'recordings'
const META_KEY = 'wiki_intercepts_meta_v1'
const MAX_LOCAL_ITEMS = 20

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
        durationSec: 3.8,
        presetIndex: 0,
        transcript: '«…хто-небудь на зв’язку?.. я не знаю, хто відкрив цю сторінку… тут лише…»',
    },
    {
        id: 'pre-02',
        code: 'ПЕРЕХОПЛЕННЯ #02',
        stamp: '32.13.1999',
        frequency: '4625.00 kHz',
        mode: 'CW',
        durationSec: 3.6,
        presetIndex: 1,
        transcript: '... --- ... / 0000 / НЕМАЄ ІНІЦІАТОРА / ПАУЗА 0.4s / ПРОДОВЖУЙТЕ ЧИТАТИ',
    },
    {
        id: 'pre-03',
        code: 'ПЕРЕХОПЛЕННЯ #03',
        stamp: '4625.000 // ∞',
        frequency: '0000.00 kHz',
        mode: 'VOICE',
        durationSec: 4.1,
        presetIndex: 2,
        transcript: '«…я думав, що це звичайна вікі. коли я натиснув “передати”, відповідь уже чекала всередині…»',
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
