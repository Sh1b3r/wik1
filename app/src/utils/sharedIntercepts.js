// Спільний ефір частоти 0000.00 kHz через Supabase (Storage + Postgres REST).
// Використовує лише публічний VITE_SUPABASE_PUBLISHABLE_KEY; при відсутності env
// або офлайн-режимі непомітно працює локально.

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || ''
const BUCKET = 'wiki-intercepts'
const TABLE = 'wiki_intercepts'
const MAX_UPLOAD_BYTES = 680 * 1024
const COOLDOWN_MS = 6000

let lastUploadAt = 0

export function isSharedInterceptsEnabled() {
    return Boolean(SUPABASE_URL && SUPABASE_KEY)
}

function makeHeaders(extra = {}) {
    return {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        ...extra,
    }
}

export async function fetchSharedIntercepts(limit = 15) {
    if (!isSharedInterceptsEnabled()) return []
    try {
        const res = await fetch(
            `${SUPABASE_URL}/rest/v1/${TABLE}?select=*&order=created_at.desc&limit=${encodeURIComponent(limit)}`,
            { headers: makeHeaders() }
        )
        if (!res.ok) return []
        const rows = await res.json()
        if (!Array.isArray(rows)) return []
        return rows.map((row) => ({
            id: `shared-${row.id}`,
            remoteId: row.id,
            createdAt: row.created_at,
            sessionId: row.session_id,
            frequency: row.frequency || '0000.00 kHz',
            mode: row.mode || 'voice',
            durationSec: Number(row.duration_sec) || 2,
            callText: row.call_text || '',
            lang: row.lang || 'uk',
            audioPath: row.audio_path,
            audioUrl: `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${row.audio_path}`,
            isShared: true,
        }))
    } catch {
        return []
    }
}

export async function uploadSharedIntercept({
    blob,
    durationSec = 2.5,
    mode = 'voice',
    callText = '',
    frequency = '0000.00 kHz',
    sessionId = 'OBS-1998-0000',
    lang = 'uk',
} = {}) {
    if (!isSharedInterceptsEnabled() || !(blob instanceof Blob)) return null
    if (blob.size <= 0 || blob.size > MAX_UPLOAD_BYTES) return null

    const now = Date.now()
    if (now - lastUploadAt < COOLDOWN_MS) return null
    lastUploadAt = now

    const rawMime = (blob.type || 'audio/wav').split(';')[0].trim().toLowerCase()
    const allowedExt = rawMime.includes('webm')
        ? 'webm'
        : rawMime.includes('ogg')
            ? 'ogg'
            : rawMime.includes('mpeg')
                ? 'mp3'
                : rawMime.includes('mp4')
                    ? 'm4a'
                    : 'wav'
    const safeContentType = ['audio/wav', 'audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4'].includes(rawMime)
        ? rawMime
        : 'audio/wav'

    const fileName = `${now}-${Math.random().toString(36).slice(2, 8)}.${allowedExt}`
    const audioPath = `tx/${fileName}`

    try {
        const upRes = await fetch(
            `${SUPABASE_URL}/storage/v1/object/${BUCKET}/${audioPath}`,
            {
                method: 'POST',
                headers: makeHeaders({
                    'Content-Type': safeContentType,
                    'x-upsert': 'false',
                }),
                body: blob,
            }
        )
        if (!upRes.ok) return null

        const safeLang = ['uk', 'ru', 'en'].includes(lang) ? lang : 'uk'
        const safeMode = mode === 'telegraph' ? 'telegraph' : 'voice'
        const safeDur = Math.max(0.2, Math.min(19.5, Number(durationSec) || 2.5))
        const rowBody = {
            session_id: String(sessionId || 'OBS-1998-0000').slice(0, 40),
            frequency: String(frequency || '0000.00 kHz').slice(0, 24),
            mode: safeMode,
            duration_sec: safeDur,
            call_text: String(callText || '').trim().slice(0, 140),
            audio_path: audioPath,
            lang: safeLang,
        }

        const insRes = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE}`, {
            method: 'POST',
            headers: makeHeaders({
                'Content-Type': 'application/json',
                Prefer: 'return=representation',
            }),
            body: JSON.stringify(rowBody),
        })
        if (!insRes.ok) return null
        const inserted = await insRes.json()
        return Array.isArray(inserted) ? inserted[0] : inserted
    } catch {
        return null
    }
}
