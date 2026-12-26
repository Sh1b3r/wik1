const CIPHER_GLYPHS = '01░▒▓█#@$%&*+=?/:;~'
const DISCOVERED_KEY = 'wiki_discovered_archives'
const RED_LINK_CLICKS_KEY = 'wiki_red_link_clicks'

// Сумісність зі старими посиланнями archive-00* -> нові символічні номери записів
export const LEGACY_ARCHIVE_ALIASES = {
    'archive-000': 'entry--0.00',
    'archive-001': 'entry-00-61',
    'archive-002': 'entry-1986-inf',
    'archive-003': 'entry-4625-0',
    'archive-004': 'entry--1-21',
    'archive-005': 'entry-32-13',
    'archive-006': 'entry-nan-0',
    'archive-007': 'entry-404-999',
}

export const HIDDEN_DISCOVERY_CODES = {
    'entry--0.00': '-0.00',
    'entry-00-61': '00:61',
    'entry-1986-inf': '1986.∞',
    'entry-4625-0': '4625.000',
    'entry--1-21': '-1/21',
    'entry-32-13': '32.13',
    'entry-nan-0': 'NaN.0',
    'entry-404-999': '404.999',
    'entry-intercepts': '4625.RX',
}

export const SECRET_SEARCH_KEYWORDS = {
    'перехваченные записи': 'entry-intercepts',
    'перехоплені записи': 'entry-intercepts',
    'перехват': 'entry-intercepts',
    '4625.rx': 'entry-intercepts',
    intercepts: 'entry-intercepts',
    'записи': 'entry-intercepts',
    'вікіпедія -0.00': 'entry--0.00',
    'vikipediya -0.00': 'entry--0.00',
    'vikipediya-0.00': 'entry--0.00',
    'нульовий архів': 'entry--0.00',
    '-0.00': 'entry--0.00',
    'вікіпедія 00:61': 'entry-00-61',
    'vikipediya 00:61': 'entry-00-61',
    'хвилина 00:61': 'entry-00-61',
    '00:61': 'entry-00-61',
    '0061': 'entry-00-61',
    'вікіпедія 1986.∞': 'entry-1986-inf',
    'vikipediya 1986.∞': 'entry-1986-inf',
    'вікіпедія 1986': 'entry-1986-inf',
    'vikipediya 1986': 'entry-1986-inf',
    'сервер 1986': 'entry-1986-inf',
    '1986.∞': 'entry-1986-inf',
    '∞.1986': 'entry-1986-inf',
    '1986': 'entry-1986-inf',
    'вікіпедія 4625.000': 'entry-4625-0',
    'vikipediya 4625.000': 'entry-4625-0',
    'частота 4625': 'entry-4625-0',
    '4625.000': 'entry-4625-0',
    '4625': 'entry-4625-0',
    'вікіпедія -1/21': 'entry--1-21',
    'vikipediya -1/21': 'entry--1-21',
    'сектор -1/21': 'entry--1-21',
    '-1/21': 'entry--1-21',
    'вікіпедія 32.13': 'entry-32-13',
    'vikipediya 32.13': 'entry-32-13',
    'дата 32.13': 'entry-32-13',
    '32.13': 'entry-32-13',
    'вікіпедія nan.0': 'entry-nan-0',
    'vikipediya nan.0': 'entry-nan-0',
    'nan.0': 'entry-nan-0',
    'вікіпедія 404.999': 'entry-404-999',
    'vikipediya 404.999': 'entry-404-999',
    '404.999': 'entry-404-999',
    parsoid: 'entry-nan-0',
    fnord: 'entry-nan-0',
    redacted: 'entry-nan-0',
    nan: 'entry-nan-0',
    'спостерігач': 'entry--0.00',
    '0000': 'entry-4625-0',
    '000': 'entry--0.00',
    'archive-000': 'entry--0.00',
    'archive-001': 'entry-00-61',
    'archive-002': 'entry-1986-inf',
    'archive-003': 'entry-4625-0',
    'archive-004': 'entry--1-21',
    'archive-005': 'entry-32-13',
    'archive-006': 'entry-nan-0',
    'archive-007': 'entry-404-999',
}

export function resolveArchiveSlug(slug) {
    if (!slug) return slug
    return LEGACY_ARCHIVE_ALIASES[slug] || slug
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
