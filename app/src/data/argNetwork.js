import {
    encryptTextBySpec,
    getSelfEncodedCipherName,
} from '../utils/ciphers.js'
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

function hashSeed(str) {
    let h = 2166136261 >>> 0
    const s = String(str || '')
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i)
        h = Math.imul(h, 16777619) >>> 0
    }
    return h >>> 0
}

export function getEncryptedConfig(slug) {
    const entry = bySlug.get(slug)
    if (!entry) return null
    const ciphers = Array.isArray(entry.ciphers) && entry.ciphers.length > 0
        ? entry.ciphers
        : [{ cipherType: entry.cipherType, cipherParam: entry.cipherParam ?? null }]
    return {
        ...entry,
        ciphers,
        cipherLabel: getSelfEncodedCipherName(entry.cipherType, entry.cipherParam),
        clueCipherLabel: getSelfEncodedCipherName(entry.clueCipher, null),
    }
}

const SYMBOL_SAFE_CIPHERS = new Set([
    'base64', 'base32', 'hex', 'binary', 'octal', 'rot47',
    'caesar', 'atbash', 'reverse', 'word-reverse', 'railfence',
    'scytale', 'vigenere', 'beaufort', 'autokey', 'columnar',
    'affine', 'xor-hex', 'cyrillic-rot16', 'keyboard-uk',
])

export function getHiddenDiscoverySpec(config) {
    if (!config) return { cipherType: 'base64', cipherParam: null }
    if (SYMBOL_SAFE_CIPHERS.has(config.cipherType)) {
        return { cipherType: config.cipherType, cipherParam: config.cipherParam ?? null }
    }
    const list = Array.isArray(config.ciphers) ? config.ciphers : []
    const safe = list.find((c) => SYMBOL_SAFE_CIPHERS.has(c.cipherType))
    if (safe) {
        return { cipherType: safe.cipherType, cipherParam: safe.cipherParam ?? null }
    }
    return { cipherType: 'base64', cipherParam: null }
}

export function getHiddenDiscoveryPayload(config) {
    if (!config) return ''
    const code = config.hiddenSearchCode || '-0.00'
    const raw = `Вікіпедія ${code}`
    const spec = getHiddenDiscoverySpec(config)
    return encryptTextBySpec(raw, spec.cipherType, spec.cipherParam)
}

export function getEncodedSiteName(config) {
    if (!config) return 'Вікіпедія'
    return encryptTextBySpec('Вікіпедія', config.cipherType, config.cipherParam)
}

export function pickBlockCipher(config, blockIndex = 0, slug = '') {
    if (!config) return { cipherType: null, cipherParam: null }
    const list = Array.isArray(config.ciphers) && config.ciphers.length > 0
        ? config.ciphers
        : [{ cipherType: config.cipherType, cipherParam: config.cipherParam ?? null }]
    if (list.length <= 1) return list[0]

    const key = slug || config.slug || ''
    if (blockIndex < list.length) {
        // Детермінована перестановка гарантує, що кожен активний шифр статті з'явиться
        const order = list.map((_, idx) => idx)
        for (let i = order.length - 1; i > 0; i--) {
            const j = hashSeed(`${key}:perm:${i}`) % (i + 1)
            const tmp = order[i]
            order[i] = order[j]
            order[j] = tmp
        }
        return list[order[blockIndex]]
    }

    const picked = hashSeed(`${key}:blk:${blockIndex}`) % list.length
    return list[picked]
}

export function encryptSnippetOrganic(rawSnippet, config, slug = '') {
    const text = String(rawSnippet || '')
    if (!config) return text
    const list = Array.isArray(config.ciphers) && config.ciphers.length > 0
        ? config.ciphers
        : [{ cipherType: config.cipherType, cipherParam: config.cipherParam ?? null }]
    const key = slug || config.slug || ''

    if (list.length >= 2 && text.length > 60 && (hashSeed(`${key}:split`) % 100) < 45) {
        const approxMid = Math.floor(text.length / 2)
        const spaceAfter = text.indexOf(' ', approxMid)
        const splitAt = spaceAfter !== -1 && spaceAfter < text.length - 12 ? spaceAfter : approxMid
        const first = text.slice(0, splitAt)
        const second = text.slice(splitAt).trimStart()
        return `${encryptTextBySpec(first, list[0].cipherType, list[0].cipherParam)} ${encryptTextBySpec(second, list[1].cipherType, list[1].cipherParam)}`
    }

    const c = pickBlockCipher(config, 0, key)
    return encryptTextBySpec(text, c.cipherType, c.cipherParam)
}

export function getClusterPeers(slug) {
    const entry = bySlug.get(slug)
    if (!entry?.sharedClusterId) return []
    return ENCRYPTED_ARTICLES
        .filter((item) => item.sharedClusterId === entry.sharedClusterId && item.slug !== slug)
        .map((item) => item.slug)
}

export function getCluesHostedInArticle(slug) {
    const seenClusters = new Set()
    const result = []
    for (let i = 0; i < ENCRYPTED_ARTICLES.length; i++) {
        const item = ENCRYPTED_ARTICLES[i]
        const hosts = Array.isArray(item.clueSourceSlugs) && item.clueSourceSlugs.length > 0
            ? item.clueSourceSlugs
            : [item.clueSourceSlug]
        if (!hosts.includes(slug)) continue
        // Не дублювати кілька однакових чипів одного кластера на одній сторінці
        if (item.sharedClusterId) {
            if (seenClusters.has(item.sharedClusterId)) continue
            seenClusters.add(item.sharedClusterId)
        }
        result.push({
            clueId: `${slug}-c${result.length}-${item.slug}`,
            targetSlug: item.slug,
            sharedClusterId: item.sharedClusterId || null,
            sharedClusterPeers: item.sharedClusterPeers || [],
            targetCipherSelfTag: getSelfEncodedCipherName(item.cipherType, item.cipherParam),
            keyTranslations: item.keyTranslations || null,
            clueChain: Array.isArray(item.clueChain) ? item.clueChain : [],
            clueNote: item.clueNote || null,
            inTextSeam: item.inTextSeam || null,
        })
    }
    return result
}

export function getEmbeddedSeamsForArticle(slug) {
    const hosted = getCluesHostedInArticle(slug)
    return hosted
        .filter((c) => c.inTextSeam && c.keyTranslations)
        .slice(0, 2)
        .map((c) => ({
            id: `seam-${c.clueId}`,
            before: c.inTextSeam.before,
            word: c.inTextSeam.word,
            after: c.inTextSeam.after,
            translations: c.keyTranslations,
            targetSlug: c.targetSlug,
            sharedClusterId: c.sharedClusterId,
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
    if (!entry) return { ok: false, rewardKey: null, unlockedClusterSlugs: [] }

    const normalized = String(rawKey || '').trim().toLowerCase()
    if (!normalized) return { ok: false, rewardKey: null, unlockedClusterSlugs: [] }

    const matched = entry.acceptedKeys.some((k) => k.toLowerCase() === normalized)
    if (!matched) return { ok: false, rewardKey: null, unlockedClusterSlugs: [] }

    const peers = entry.sharedClusterId ? getClusterPeers(slug) : []
    const toUnlock = [slug, ...peers]
    const unlockedClusterSlugs = []

    if (typeof window !== 'undefined') {
        try {
            const current = getUnlockedArticles()
            const currentSet = new Set(current)
            for (const target of toUnlock) {
                if (!currentSet.has(target)) {
                    currentSet.add(target)
                    if (target !== slug) unlockedClusterSlugs.push(target)
                }
            }
            window.localStorage.setItem(UNLOCKED_STORAGE_KEY, JSON.stringify(Array.from(currentSet)))
        } catch {
            // ignore
        }
    }

    return {
        ok: true,
        rewardKey: entry.rewardKey || null,
        unlockedClusterSlugs,
    }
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

export const SECTOR_SPINE = [
    { keyId: 'KEY-01', sector: 'SEC-01', label: 'Космос і час', anchorSlug: 'fermi-paradox', entrySlug: 'oumuamua', keystoneSlug: 'vela-incident', token: 'VELA-79' },
    { keyId: 'KEY-02', sector: 'SEC-02', label: 'Океан і Земля', anchorSlug: 'mariana-trench', entrySlug: 'upsweep-sound', keystoneSlug: 'lake-vostok', token: 'VOSTOK-15' },
    { keyId: 'KEY-03', sector: 'SEC-03', label: 'Шифри й книги', anchorSlug: 'phaistos', entrySlug: 'rohonc-codex', keystoneSlug: 'kryptos', token: 'KRYPTOS-K4' },
    { keyId: 'KEY-04', sector: 'SEC-04', label: 'Зникнення', anchorSlug: 'mary-celeste', entrySlug: 'flannan-isles', keystoneSlug: 'somerton-man', token: 'TAMAM-48' },
    { keyId: 'KEY-05', sector: 'SEC-05', label: 'Радіо та інтернет', anchorSlug: 'conet-project', entrySlug: 'uvb76', keystoneSlug: 'cicada-3301', token: 'CICADA-3301' },
    { keyId: 'KEY-06', sector: 'SEC-06', label: 'Артефакти', anchorSlug: 'gobekli-tepe', entrySlug: 'derinkuyu', keystoneSlug: 'piri-reis-map', token: 'PIRI-1513' },
    { keyId: 'KEY-07', sector: 'SEC-07', label: 'Біологія і розум', anchorSlug: 'dancing-plague-1518', entrySlug: 'taos-hum', keystoneSlug: 'blindsight', token: 'V1-SHADOW' },
]

export function getArchiveProgression() {
    const unlockedSet = new Set(getUnlockedArticles())
    const keysCount = getCollectedSectorKeys().length
    const unlockedCount = unlockedSet.size
    const override = isFinaleOverrideActive()

    let act = 0
    if (override || keysCount >= SECTOR_KEYS.length) act = 4
    else if (keysCount >= 5) act = 3
    else if (keysCount >= 3) act = 2
    else if (keysCount >= 1 || unlockedCount >= 2) act = 1

    const sectors = SECTOR_SPINE.map((s) => ({
        ...s,
        entryUnlocked: unlockedSet.has(s.entrySlug),
        keystoneUnlocked: unlockedSet.has(s.keystoneSlug),
    }))
    const nextRecommendedSector = sectors.find((s) => !s.keystoneUnlocked) || null

    return {
        keysCount,
        totalKeys: SECTOR_KEYS.length,
        unlockedCount,
        totalEncrypted: ENCRYPTED_ARTICLES.length,
        act,
        override,
        sectors,
        nextRecommendedSector,
    }
}

export function getEscalationNotice(act, profileId, keysCount, unlockedCount) {
    if (act <= 0) return null
    if (act === 1) {
        return `Зріз ${profileId}: індекс помітив повторюване читання (відкрито ${unlockedCount}, ключів ${keysCount}/7).`
    }
    if (act === 2) {
        return `Зауваження журналу для ${profileId}: свідки в цих статтях ніколи не існували — лишаються ще ${7 - keysCount} сектор(и).`
    }
    if (act === 3) {
        return `Хвиля 0000.00 kHz реагує на сесію ${profileId} — залишився останній ривок (${keysCount}/7 ключів).`
    }
    return `Усі 7 ключів зафіксовано (${profileId}). Вузол /sec-00/ і частота 0000.00 kHz відкриті.`
}

export function resetAllArgProgress() {
    if (typeof window === 'undefined') return
    const keys = [
        UNLOCKED_STORAGE_KEY,
        CLEAR_MODE_KEY,
        FINALE_OVERRIDE_KEY,
        'wiki_arg_clue_progress_v1',
        'wiki_arg_inline_chips_v1',
        'wiki_discovered_archives',
    ]
    for (const k of keys) {
        try {
            window.localStorage.removeItem(k)
        } catch {
            // ignore storage errors
        }
    }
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
