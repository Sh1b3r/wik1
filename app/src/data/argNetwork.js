import { CIPHER_LABELS, encryptTextBySpec } from '../utils/ciphers.js'
import { ENCRYPTED_ARTICLES, ROOT_UNWRAPPED_SLUGS } from './generatedArgWeb.js'

export { ENCRYPTED_ARTICLES, ROOT_UNWRAPPED_SLUGS }

export const SECTOR_KEYS = ENCRYPTED_ARTICLES
    .filter((entry) => entry.tier === 'keystone' && entry.rewardKey)
    .map((entry) => ({
        ...entry.rewardKey,
        articleSlug: entry.slug,
    }))

export const OMEGA_OVERRIDE_KEYS = ['омега-1998', 'omega-1998', 'sec-00', 'омега1998']

const UNLOCKED_STORAGE_KEY = 'wiki_arg_unlocked_v1'
const CLEAR_MODE_KEY = 'wiki_arg_clear_mode_v1'
const FINALE_OVERRIDE_KEY = 'wiki_arg_finale_override_v1'
const OBSERVER_KEY = 'wiki_arg_observer_v1'

const bySlug = new Map(ENCRYPTED_ARTICLES.map((item) => [item.slug, item]))

export function getEncryptedConfig(slug) {
    const entry = bySlug.get(slug)
    if (!entry) return null
    return {
        ...entry,
        cipherLabel: CIPHER_LABELS[entry.cipherType] || entry.cipherType,
        clueCipherLabel: CIPHER_LABELS[entry.clueCipher] || entry.clueCipher,
    }
}

export function getCluesHostedInArticle(slug) {
    return ENCRYPTED_ARTICLES
        .filter((item) => item.clueSourceSlug === slug)
        .map((item, idx) => ({
            clueId: `${slug}-c${idx}`,
            clueCipher: item.clueCipher,
            clueCipherLabel: CIPHER_LABELS[item.clueCipher] || item.clueCipher,
            encodedClue: encryptTextBySpec(item.cluePlaintext, item.clueCipher, null),
        }))
}

export function getUnlockedArticles() {
    if (typeof window === 'undefined') return []
    try {
        const raw = window.localStorage.getItem(UNLOCKED_STORAGE_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export function isArticleUnlocked(slug) {
    return getUnlockedArticles().includes(slug)
}

export function getClearArchiveMode() {
    if (typeof window === 'undefined') return false
    try {
        return window.localStorage.getItem(CLEAR_MODE_KEY) === '1'
    } catch {
        return false
    }
}

export function setClearArchiveMode(enabled) {
    if (typeof window === 'undefined') return
    try {
        window.localStorage.setItem(CLEAR_MODE_KEY, enabled ? '1' : '0')
    } catch {
        // ignore storage errors
    }
}

export function isArticleReadable(slug) {
    if (!bySlug.has(slug)) return true
    return isArticleUnlocked(slug) || getClearArchiveMode()
}

export function tryUnlockArticle(slug, rawKey) {
    const entry = bySlug.get(slug)
    if (!entry) return { ok: false, rewardKey: null }

    const normalized = String(rawKey || '').trim().toLowerCase()
    if (!normalized) return { ok: false, rewardKey: null }

    const matched = entry.acceptedKeys.some((k) => k.toLowerCase() === normalized)
    if (!matched) return { ok: false, rewardKey: null }

    if (typeof window !== 'undefined') {
        try {
            const current = getUnlockedArticles()
            if (!current.includes(slug)) {
                window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify([...current, slug]))
            }
        } catch {
            // ignore
        }
    }

    return { ok: true, rewardKey: entry.rewardKey || null }
}

export function getCollectedSectorKeys() {
    const unlocked = new Set(getUnlockedArticles())
    return SECTOR_KEYS.filter((sk) => unlocked.has(sk.articleSlug))
}

export function isFinaleOverrideActive() {
    if (typeof window === 'undefined') return false
    try {
        return window.localStorage.getItem(FINALE_OVERRIDE_KEY) === '1'
    } catch {
        return false
    }
}

export function tryOmegaOverride(rawKey) {
    const normalized = String(rawKey || '').trim().toLowerCase()
    if (!OMEGA_OVERRIDE_KEYS.includes(normalized)) return false
    if (typeof window !== 'undefined') {
        try {
            window.localStorage.setItem(FINALE_OVERRIDE_KEY, '1')
        } catch {
            // ignore
        }
    }
    return true
}

export function isFinaleUnlocked() {
    return isFinaleOverrideActive() || getCollectedSectorKeys().length >= SECTOR_KEYS.length
}

export function getObserverProfile() {
    if (typeof window === 'undefined') {
        return { id: 'OBS-1998-0000', startedAt: '1998-11-22T00:00:00Z' }
    }
    try {
        const raw = window.localStorage.getItem(OBSERVER_KEY)
        if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed?.id) return parsed
        }
        const randHex = Math.floor(Math.random() * 0xffff)
            .toString(16)
            .toUpperCase()
            .padStart(4, '0')
        const profile = {
            id: `OBS-1998-${randHex}`,
            startedAt: new Date().toISOString(),
        }
        window.localStorage.setItem(OBSERVER_KEY, JSON.stringify(profile))
        return profile
    } catch {
        return { id: 'OBS-1998-404A', startedAt: new Date().toISOString() }
    }
}
