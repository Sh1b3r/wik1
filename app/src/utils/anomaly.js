const CIPHER_GLYPHS = '01░▒▓█#@$%&*+=?/:;~'
const DISCOVERED_KEY = 'wiki_discovered_archives'
const RED_LINK_CLICKS_KEY = 'wiki_red_link_clicks'

export const SECRET_SEARCH_KEYWORDS = {
    parsoid: 'archive-006',
    fnord: 'archive-006',
    redacted: 'archive-006',
    'спостерігач': 'archive-000',
    '0000': 'archive-003',
    'archive-000': 'archive-000',
    'archive-001': 'archive-001',
    'archive-002': 'archive-002',
    'archive-003': 'archive-003',
    'archive-004': 'archive-004',
    'archive-005': 'archive-005',
    'archive-006': 'archive-006',
    'archive-007': 'archive-007',
    '000': 'archive-000',
}

export function scrambleText(text, revealRatio = 0) {
    if (!text) return ''
    return text
        .split('')
        .map((char, index) => {
            if (char === ' ' || char === '\n') return char
            const threshold = index / Math.max(text.length, 1)
            if (threshold < revealRatio) return char
            return CIPHER_GLYPHS[Math.floor(Math.random() * CIPHER_GLYPHS.length)]
        })
        .join('')
}

export function flickerChars(text, count = 2) {
    if (!text || text.length === 0) return ''
    const chars = text.split('')
    const indices = []
    for (let i = 0; i < chars.length; i++) {
        if (chars[i] !== ' ' && chars[i] !== '\n') indices.push(i)
    }
    if (indices.length === 0) return text
    for (let k = 0; k < Math.min(count, indices.length); k++) {
        const pickIdx = indices[Math.floor(Math.random() * indices.length)]
        chars[pickIdx] = CIPHER_GLYPHS[Math.floor(Math.random() * CIPHER_GLYPHS.length)]
    }
    return chars.join('')
}

export function shouldTriggerAnomaly(chance = 0.08) {
    return Math.random() < chance
}

export function pickRedactionLength(min = 3, max = 9) {
    return Math.floor(Math.random() * (max - min + 1)) + min
}

export function checkPrefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    try {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
        return false
    }
}

export function getDiscoveredArchives() {
    if (typeof window === 'undefined') return []
    try {
        const raw = window.localStorage.getItem(DISCOVERED_KEY)
        const parsed = raw ? JSON.parse(raw) : []
        return Array.isArray(parsed) ? parsed : []
    } catch {
        return []
    }
}

export function recordDiscoveredArchive(slug) {
    if (typeof window === 'undefined' || !slug) return []
    try {
        const current = getDiscoveredArchives()
        if (current.includes(slug)) return current
        const next = [...current, slug]
        window.localStorage.setItem(DISCOVERED_KEY, JSON.stringify(next))
        return next
    } catch {
        return []
    }
}

export function incrementRedLinkClicks(threshold = 7) {
    if (typeof window === 'undefined') return false
    try {
        const raw = window.sessionStorage.getItem(RED_LINK_CLICKS_KEY)
        const next = (parseInt(raw || '0', 10) || 0) + 1
        window.sessionStorage.setItem(RED_LINK_CLICKS_KEY, String(next))
        return next === threshold
    } catch {
        return false
    }
}
